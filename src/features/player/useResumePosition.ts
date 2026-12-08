import { useEffect, type RefObject } from "react";

export function useResumePosition(
  videoRef: RefObject<HTMLVideoElement | null>,
  id: string,
) {
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const key = `pos:${id}`;
    let lastSaved = 0;

    const onLoaded = () => {
      const saved = Number(safeGet(key));
      if (saved > 5 && saved < video.duration - 10) video.currentTime = saved;
    };
    const onTime = () => {
      if (Math.abs(video.currentTime - lastSaved) < 5) return; // write at most every 5 seconds
      lastSaved = video.currentTime;
      safeSet(key, String(Math.floor(video.currentTime)));
    };
    const onEnded = () => safeSet(key, "0");
    video.addEventListener("loadedmetadata", onLoaded);
    video.addEventListener("timeupdate", onTime);
    video.addEventListener("ended", onEnded);
    return () => {
      video.removeEventListener("loadedmetadata", onLoaded);
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("ended", onEnded);
    };
  }, [videoRef, id]);
}

function safeGet(k: string) {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function safeSet(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* ignore */
  }
}
