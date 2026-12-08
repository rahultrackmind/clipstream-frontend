import { Link } from 'react-router';
import { useUpload } from './useUpload';

const pct = (a: number, b: number) => (b ? Math.floor((a / b) * 100) : 0);

export function UploadPage() {
  const { state, start, pause, resume, cancel, reset } = useUpload();

  switch (state.tag) {
    case 'idle':
    case 'cancelled':
      return (
        <input type="file" accept="video/mp4,video/quicktime,video/webm"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) start(f); }} />
      );
    case 'creating':
      return <p>Preparing upload…</p>;
    case 'uploading':
    case 'paused':
      return (
        <div>
          <progress value={state.sentBytes} max={state.totalBytes} />
          <span> {pct(state.sentBytes, state.totalBytes)}%</span>
          {state.tag === 'uploading'
            ? <button onClick={pause}>Pause</button>
            : <button onClick={resume}>Resume</button>}
          <button onClick={() => void cancel()}>Cancel</button>
        </div>
      );
          case 'completing':
      return <p>Verifying upload…</p>;
    case 'processing':
      return <p>Processing{state.stage ? `: ${state.stage} ${state.percent}%` : '…'}</p>;
    case 'ready':
      return <p>Ready! <Link to={`/watch/${state.videoId}`}>Watch it</Link></p>;
    case 'failed':
      return (
        <div role="alert">
          <p>{state.message}</p>
          {state.retryable && state.file && <button onClick={() => start(state.file!)}>Try again</button>}
          <button onClick={reset}>Start over</button>
        </div>
      );
  }
}