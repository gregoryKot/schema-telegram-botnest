import { useCallback, useState } from 'react';
import { isWhySeen, markWhySeen } from './whySeen';
import { trackHomeTile } from './trackHomeTile';
import { useEntryFlowsDone } from '../../components/appShell/entryQueue';

export type WhyMode = 'auto' | 'manual' | null;

/**
 * Подсказка первого входа (FirstRunTour, mode) и лист «Зачем это всё» (sheet). Подсказка сама открывается один раз новичку — когда экран готов
 * (профиль загружен, иначе лист мигнёт поверх скелетона) и в аккаунте ещё нет
 * ни оценок, ни записей; дальше — по кнопке «Зачем это?». Лист — по «Подробнее» на последнем шаге
 * (на «Ещё» — свой вход): два объяснения подряд сами не всплывают. Закрытие (любое)
 * ставит флаг, и автопоказ больше не повторяется. Ждёт конца очереди входов
 * (форма обращения, согласия, ссылка): иначе новичок видел три слоя сразу (QA 2026-11, A-З7).
 */
export function useWhySheet({ ready, hasHistory }: { ready: boolean; hasHistory: boolean }) {
  const [mode, setMode] = useState<WhyMode>(null);
  const [sheet, setSheet] = useState(false);
  const [decided, setDecided] = useState(false);
  const entryDone = useEntryFlowsDone();
  // Решение принимается один раз, в момент готовности: корректировка состояния в рендере.
  if (ready && entryDone && !decided) {
    setDecided(true);
    if (!hasHistory && !isWhySeen()) setMode('auto');
  }
  const open = useCallback(() => { trackHomeTile('why'); setMode('manual'); }, []);
  const close = useCallback((next?: 'more') => { markWhySeen(); setMode(null); if (next === 'more') setSheet(true); }, []);
  const closeSheet = useCallback(() => setSheet(false), []);
  return { mode, open, close, sheet, closeSheet };
}
