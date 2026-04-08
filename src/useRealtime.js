import { useEffect } from 'react';

export function useRealtime(onMessage) {
  useEffect(() => {
    const es = new EventSource('http://localhost:5000/api/stream');
    es.onmessage = (e) => {
      try { onMessage(JSON.parse(e.data)); } catch {}
    };
    return () => es.close();
  }, []);
}
