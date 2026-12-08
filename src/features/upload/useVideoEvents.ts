import { useEffect, useRef } from "react";

export type ServerEvent =
  | { kind: "status"; status: string; reason?: string }
  | { kind: "progress"; stage: string; percent: number };

export function useVideoEvents(
  videoId: string | null,
  onEvent: (e: ServerEvent) => void,
) {
  const latest = useRef(onEvent);
  useEffect(() => {
    latest.current = onEvent;
  });

  useEffect(() => {
    if (!videoId) return;
    const es = new EventSource(`/api/videos/${videoId}/events`);
    es.addEventListener("status", (m) =>
      latest.current({ kind: "status", ...JSON.parse(m.data) }),
    );
    es.addEventListener("progress", (m) =>
      latest.current({ kind: "progress", ...JSON.parse(m.data) }),
    );
    return () => es.close();
  }, [videoId]);
}
