// Одно состояние «что открыто» поверх раздела AppShell и подмножества, по которым
// родитель решает про inert фона и обновление экранов после закрытия.
import { useMemo, useState } from 'react';

export type OverlayId =
  | 'settings' | 'practices' | 'plans' | 'schemaInfo' | 'history' | 'tracker' | 'diaries'
  | 'childhoodWheel' | 'todayNote' | 'therapistDisclaimer' | 'sosCard' | 'palette'
  | 'quickAction' | 'celebration';

/** Свои флаги здесь; настройки, быстрое действие и праздник приходят значениями из useOverlays. */
export type FlagOverlayId = Exclude<OverlayId, 'settings' | 'quickAction' | 'celebration'>;

/** После закрытия этих оверлеев перечитывается «Сегодня». */
export const TODAY_REFRESH: readonly OverlayId[] = ['tracker', 'history', 'diaries', 'schemaInfo'];
/** После закрытия этих перечитывается «Профиль». */
export const PROFILE_REFRESH: readonly OverlayId[] = ['settings', 'practices', 'plans', 'tracker', 'history', 'childhoodWheel'];

export function useOpenFlags() {
  const [flags, setFlags] = useState<ReadonlySet<FlagOverlayId>>(() => new Set());
  // Сеттеры стабильны: эффекты AppShell и обработчики клавиш держат их без deps.
  const setters = useMemo(() => {
    const make = (id: FlagOverlayId) => (on: boolean) => setFlags((prev) => {
      if (prev.has(id) === on) return prev;
      const next = new Set(prev);
      if (on) next.add(id); else next.delete(id);
      return next;
    });
    return {
      practices: make('practices'), plans: make('plans'), schemaInfo: make('schemaInfo'),
      history: make('history'), tracker: make('tracker'), diaries: make('diaries'),
      childhoodWheel: make('childhoodWheel'), todayNote: make('todayNote'),
      therapistDisclaimer: make('therapistDisclaimer'), sosCard: make('sosCard'), palette: make('palette'),
    } satisfies Record<FlagOverlayId, (on: boolean) => void>;
  }, []);
  return [flags, setters] as const;
}
