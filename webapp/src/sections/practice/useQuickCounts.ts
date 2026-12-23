// Мета квадратов «Здесь и сейчас» — только из реальных данных: сколько раз пройдены заземление и
// «Стоп» (getPracticeSessions) и сколько сохранено карточек «Мне плохо» (getFlashcardsCount: число без
// самих карточек, только если квадрат на экране). undefined — ещё грузится (плашка-скелетон), null — не
// пришло (квадрат без меты, без выдуманного нуля).
import { useCallback } from 'react';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import { api } from '../../api';

export type QuickCount = number | null | undefined;
export interface QuickCounts { grounding: QuickCount; stop: QuickCount; sos: QuickCount }

type Sessions = Awaited<ReturnType<typeof api.getPracticeSessions>>;

export function useQuickCounts(withSos: boolean): QuickCounts {
  const fetchSessions = useCallback(() => api.getPracticeSessions()
    .catch((e: unknown) => { console.error('getPracticeSessions failed', e); throw e; }), []);
  const sessionsLoad = useAsyncData<Sessions | undefined>(fetchSessions, undefined);
  const sessions = sessionsLoad.failed ? null : sessionsLoad.data;

  const fetchSos = useCallback(() => {
    if (!withSos) return idle<number>();
    return api.getFlashcardsCount().then(({ count }) => count,
      (e: unknown) => { console.error('getFlashcardsCount failed', e); throw e; });
  }, [withSos]);
  const sosLoad = useAsyncData<QuickCount>(fetchSos, undefined);
  const sos = sosLoad.failed ? null : sosLoad.data;

  const session = (id: 'grounding' | 'stop'): QuickCount =>
    sessions === undefined ? undefined : (sessions?.[id] ?? null);
  return { grounding: session('grounding'), stop: session('stop'), sos: withSos ? sos : null };
}
