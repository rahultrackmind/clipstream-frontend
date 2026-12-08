import { useResumePosition } from './useResumePosition';
import { useVideoPlayer } from './useVideoPlayer';

export function VideoPlayer({ id, src, poster }: { id: string; src: string; poster?: string }) {
  const { videoRef, qualities, current, auto, chooseQuality } = useVideoPlayer(src);
  useResumePosition(videoRef, id);
  const now = qualities.find((q) => q.index === current);

  return (
    <div>
      <video ref={videoRef} controls playsInline poster={poster} style={{ width: '100%', maxWidth: 960 }} />
      {qualities.length > 0 && (
        <select value={auto ? -1 : current} onChange={(e) => chooseQuality(Number(e.target.value))}>
          <option value={-1}>Auto{auto && now ? ` (${now.height}p)` : ''}</option>
          {qualities.map((q) => <option key={q.index} value={q.index}>{q.height}p</option>)}
        </select>
      )}
    </div>
  );
}