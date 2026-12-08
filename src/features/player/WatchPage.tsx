import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { api } from '../../lib/api';
import { VideoPlayer } from './VideoPlayer';

type Watch = { id: string; title: string; hlsUrl: string; thumbnailUrl: string | null };

export function WatchPage() {
  const { id = '' } = useParams();
  const [data, setData] = useState<Watch | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let stale = false;
    setData(null);
    api<Watch>(`/watch/${id}`)
      .then((d) => { if (!stale) setData(d); })
      .catch((e) => { if (!stale) setError((e as Error).message); });
    return () => { stale = true; };
  }, [id]);
    if (error) return <p role="alert">{error}</p>;
  if (!data) return <p>Loading…</p>;
  return (
    <div>
      <h1>{data.title}</h1>
      <VideoPlayer id={data.id} src={data.hlsUrl} poster={data.thumbnailUrl ?? undefined} />
    </div>
  );
}