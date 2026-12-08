import { api } from "../../lib/api";
import { putPart } from "./put-part";
import {
  clearSession,
  loadSession,
  saveSession,
  type Session,
} from "./resume-store";

const TYPES: Record<string, string> = {
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
};

async function startOrResume(
  file: File,
): Promise<{ s: Session; done: Set<number> }> {
  const saved = loadSession(file);
  if (saved) {
    try {
      const st = await api<{ status: string; uploadedParts: number[] }>(
        `/videos/${saved.videoId}/upload`,
      );
      if (st.status === "uploading")
        return { s: saved, done: new Set(st.uploadedParts) };
    } catch {
      /* gone or not ours: start fresh */
    }
    clearSession(file);
  }
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const created = await api<{
    videoId: string;
    partSize: number;
    partCount: number;
  }>("/videos", {
    method: "POST",
    body: JSON.stringify({
      title: file.name,
      sizeBytes: file.size,
      contentType: file.type || TYPES[ext],
    }),
  });
  saveSession(file, created);
  return { s: created, done: new Set() };
}
function urlProvider(videoId: string, pending: number[]) {
  const cache = new Map<number, string>();
  return {
    async get(part: number) {
      if (!cache.has(part)) {
        const batch = [
          part,
          ...pending.filter((p) => !cache.has(p)).slice(0, 19),
        ];
        const { urls } = await api<{
          urls: { partNumber: number; url: string }[];
        }>(`/videos/${videoId}/upload/part-urls`, {
          method: "POST",
          body: JSON.stringify({ partNumbers: batch }),
        });
        for (const u of urls) cache.set(u.partNumber, u.url);
      }
      return cache.get(part)!;
    },
    forget: (part: number) => cache.delete(part),
  };
}
export type EngineEvents = {
  created(videoId: string, totalBytes: number, sentBytes: number): void;
  progress(sentBytes: number): void;
  completing(): void;
};

export async function runUpload(
  file: File,
  signal: AbortSignal,
  on: EngineEvents,
) {
  const { s, done } = await startOrResume(file);
  const sizeOf = (p: number) =>
    Math.min(s.partSize, file.size - (p - 1) * s.partSize);
  let confirmed = [...done].reduce((sum, p) => sum + sizeOf(p), 0);
  const inFlight = new Map<number, number>();
  const report = () =>
    on.progress(confirmed + [...inFlight.values()].reduce((a, b) => a + b, 0));
  on.created(s.videoId, file.size, confirmed);

  const queue = Array.from({ length: s.partCount }, (_, i) => i + 1).filter(
    (p) => !done.has(p),
  );
  const urls = urlProvider(s.videoId, queue);

  async function sendPart(part: number) {
    const start = (part - 1) * s.partSize;
    const blob = file.slice(start, start + sizeOf(part));
    for (let attempt = 1; ; attempt++) {
      try {
        await putPart(await urls.get(part), blob, signal, (loaded) => {
          inFlight.set(part, loaded);
          report();
        });
        break;
      } catch (err) {
        inFlight.delete(part);
        urls.forget(part);
        if (signal.aborted || attempt === 5) throw err;
        await new Promise((r) =>
          setTimeout(r, 500 * 2 ** attempt + Math.random() * 500),
        );
      }
    }
    inFlight.delete(part);
    confirmed += blob.size;
    report();
  }
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let p = queue.shift(); p !== undefined; p = queue.shift())
        await sendPart(p);
    }),
  );

  on.completing();
  await api(`/videos/${s.videoId}/upload/complete`, { method: "POST" });
  clearSession(file);
  return s.videoId;
}
