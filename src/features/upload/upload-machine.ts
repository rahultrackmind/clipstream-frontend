type Bytes = { videoId: string; sentBytes: number; totalBytes: number };

export type UploadState =
  | { tag: "idle" }
  | { tag: "creating"; file: File }
  | ({ tag: "uploading"; file: File } & Bytes)
  | ({ tag: "paused"; file: File } & Bytes)
  | { tag: "completing"; videoId: string }
  | { tag: "processing"; videoId: string; stage?: string; percent?: number }
  | { tag: "ready"; videoId: string }
  | { tag: "failed"; message: string; file?: File; retryable: boolean }
  | { tag: "cancelled" };

export type UploadEvent =
  | { type: "START"; file: File }
  | { type: "CREATED"; videoId: string; totalBytes: number; sentBytes: number }
  | { type: "PROGRESS"; sentBytes: number }
  | { type: "PAUSE" }
  | { type: "RESUME" }
  | { type: "COMPLETING" }
  | { type: "COMPLETED"; videoId: string }
  | { type: "SERVER_PROGRESS"; stage: string; percent: number }
  | { type: "SERVER_STATUS"; status: string; reason?: string }
  | { type: "ERROR"; message: string; retryable: boolean }
  | { type: "CANCEL" }
  | { type: "RESET" };

export const initialUpload: UploadState = { tag: "idle" };

export function uploadReducer(s: UploadState, e: UploadEvent): UploadState {
  switch (e.type) {
    case "START":
      return s.tag === "idle" ||
        s.tag === "failed" ||
        s.tag === "cancelled" ||
        s.tag === "ready"
        ? { tag: "creating", file: e.file }
        : s;

    case "CREATED":
      if (s.tag !== "creating" && s.tag !== "uploading") return s;
      return {
        tag: "uploading",
        file: s.file,
        videoId: e.videoId,
        totalBytes: e.totalBytes,
        sentBytes: e.sentBytes,
      };

    case "PROGRESS":
      return s.tag === "uploading" ? { ...s, sentBytes: e.sentBytes } : s;

    case "PAUSE":
      return s.tag === "uploading" ? { ...s, tag: "paused" } : s;

    case "RESUME":
      return s.tag === "paused" ? { ...s, tag: "uploading" } : s;
    case "COMPLETING":
      return s.tag === "uploading"
        ? { tag: "completing", videoId: s.videoId }
        : s;

    case "COMPLETED":
      return s.tag === "completing"
        ? { tag: "processing", videoId: e.videoId }
        : s;

    case "SERVER_PROGRESS":
      return s.tag === "processing"
        ? { ...s, stage: e.stage, percent: e.percent }
        : s;

    case "SERVER_STATUS":
      if (s.tag !== "processing") return s;
      if (e.status === "ready") return { tag: "ready", videoId: s.videoId };
      if (e.status === "failed")
        return {
          tag: "failed",
          message: e.reason ?? "Processing failed",
          retryable: false,
        };
      return s;
    case "ERROR":
      if (
        s.tag === "idle" ||
        s.tag === "ready" ||
        s.tag === "cancelled" ||
        s.tag === "failed"
      )
        return s;
      return {
        tag: "failed",
        message: e.message,
        retryable: e.retryable,
        file: "file" in s ? s.file : undefined,
      };

    case "CANCEL":
      return s.tag === "creating" ||
        s.tag === "uploading" ||
        s.tag === "paused" ||
        s.tag === "failed"
        ? { tag: "cancelled" }
        : s;

    case "RESET":
      return initialUpload;
  }
}
