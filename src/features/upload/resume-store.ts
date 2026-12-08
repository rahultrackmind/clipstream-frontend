export type Session = { videoId: string; partSize: number; partCount: number };
const keyFor = (f: File) => `upload:${f.name}:${f.size}:${f.lastModified}`;

export function loadSession(f: File): Session | null {
  try {
    const raw = localStorage.getItem(keyFor(f));
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}
export function saveSession(f: File, s: Session) {
  try {
    localStorage.setItem(keyFor(f), JSON.stringify(s));
  } catch {
    /* storage full or blocked */
  }
}
export function clearSession(f: File) {
  try {
    localStorage.removeItem(keyFor(f));
  } catch {
    /* ignore */
  }
}
