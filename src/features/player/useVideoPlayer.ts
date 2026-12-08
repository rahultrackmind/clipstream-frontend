import Hls from "hls.js";
import { useEffect, useRef, useState } from "react";

export type Quality = { index: number; height: number; kbps: number };

export function useVideoPlayer(src: string | null) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [qualities, setQualities] = useState<Quality[]>([]);
  const [current, setCurrent] = useState(-1);
  const [auto, setAuto] = useState(true);
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    if (Hls.isSupported()) {
      const hls = new Hls();
      hlsRef.current = hls;
      hls.on(Hls.Events.MANIFEST_PARSED, () =>
        setQualities(
          hls.levels.map((l, index) => ({
            index,
            height: l.height,
            kbps: Math.round(l.bitrate / 1000),
          })),
        ),
      );
      hls.on(Hls.Events.LEVEL_SWITCHED, (_e, d) => setCurrent(d.level));
      hls.loadSource(src);
      hls.attachMedia(video);
      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    }

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src;
      return () => {
        video.removeAttribute("src");
        video.load();
      };
    }
  }, [src]);
  function chooseQuality(index: number) {
    if (!hlsRef.current) return;
    hlsRef.current.currentLevel = index; // -1 turns automatic switching back on
    setAuto(index === -1);
  }
  return { videoRef, qualities, current, auto, chooseQuality };
}
