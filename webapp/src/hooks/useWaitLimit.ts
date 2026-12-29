import { useEffect, useState } from 'react';

/** Второй ответ экрана ждём вместе с первым, но не дольше `limitMs`; дождались — силуэт больше не возвращается. */
export function useWaitLimit(pending: boolean, limitMs = 1500): boolean {
  const [waiting, setWaiting] = useState(pending);
  if (waiting && !pending) setWaiting(false);
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setWaiting(false), limitMs);
    return () => clearTimeout(timer);
  }, [waiting, limitMs]);
  return waiting && pending;
}
