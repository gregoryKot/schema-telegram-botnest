import { useEffect, useState } from 'react';
import { api, reportClientError, type ModeMapMeta, type ModeMapFull, type UserId } from '../../api';

/** Список карт клиента и открытая из него (initialMapId, иначе первая). Сбой — `failed`, а не «карт нет». */
export function useMapList(clientId: UserId, initialMapId: number | undefined, onPick: ((id: number | null) => void) | undefined, onOpenFail: () => void) {
  const [maps, setMaps] = useState<ModeMapMeta[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [activeMap, setActiveMap] = useState<ModeMapFull | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Reset to the loading state when the viewed client changes: adjusting state
  // during render (not in an effect) is the documented pattern for a changing prop.
  const [seenClient, setSeenClient] = useState(clientId);
  if (clientId !== seenClient) { setSeenClient(clientId); setLoading(true); setFailed(false); }

  useEffect(() => {
    let alive = true;
    api.listModeMaps(clientId)
      .then(async (list) => {
        if (!alive) return;
        setFailed(false);
        const first = list.find(m => m.id === initialMapId) ?? list[0];
        if (initialMapId !== undefined && first?.id !== initialMapId) onPick?.(null);
        // Не открылась только карта — список остаётся, открыть можно другую.
        const full = first ? await api.getModeMap(first.id).catch((error: unknown) => {
          reportClientError({ message: 'mode map open failed', section: 'therapist', error });
          return undefined;
        }) : null;
        if (!alive) return;
        setMaps(list); // вместе с картой: полоса карт не двигает силуэт
        if (full === undefined) onOpenFail();
        setActiveId(full ? first.id : null);
        setActiveMap(full ?? null);
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (!alive) return;
        // Карты прошлого клиента под сбоем не оставляем.
        setMaps([]); setActiveId(null); setActiveMap(null);
        setFailed(true); setLoading(false);
        reportClientError({ message: 'mode maps load failed', section: 'therapist', error });
      });
    return () => { alive = false; };
  }, [clientId, initialMapId, attempt]); // eslint-disable-line react-hooks/exhaustive-deps -- onPick и onOpenFail не перезагружают список

  const retry = () => { setFailed(false); setLoading(true); setAttempt(n => n + 1); };
  return { maps, setMaps, activeId, setActiveId, activeMap, setActiveMap, loading, setLoading, failed, retry };
}
