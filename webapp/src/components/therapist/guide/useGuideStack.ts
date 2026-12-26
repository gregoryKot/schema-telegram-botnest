import { useCallback, useState } from 'react';
import type { GuideFrom } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import type { SheetBack } from '../ConceptFullscreenSheet';

/** Что за лист открыт: `from` — раздел, из которого открыли технику (туда ложится «Делали сегодня»), `day` — день строки журнала. */
export interface GuideTarget {
  kind: 'mode' | 'schema' | 'technique' | 'need' | 'concern' | 'phase' | 'note';
  id: string;
  from?: GuideFrom;
  day?: string;
}
/** Открытый лист: `key` — свой у каждого открытия, `back` — сюда лист кладёт свой goBack. */
export type GuideEntry = GuideTarget & { key: number; back: { current: SheetBack | null } };

let lastKey = 0;
const entry = (target: GuideTarget): GuideEntry => ({ ...target, key: ++lastKey, back: { current: null } });
const same = (a: GuideTarget, b: GuideTarget) => a.kind === b.kind && a.id === b.id && a.from?.kind === b.from?.kind && a.from?.id === b.from?.id;

/**
 * Открытые листы справочника стопкой: связанный лист ложится поверх прежнего, «Назад» возвращает к нему — на той же
 * вкладке и том же месте. `start` — лист из списка, поиска или плашки (стопка заново), `push` — из открытого листа;
 * лист, что уже лежит в стопке, второй раз не кладётся: закрывается всё, что над ним.
 */
export function useGuideStack() {
  const [stack, setStack] = useState<GuideEntry[]>([]);
  const start = useCallback((target: GuideTarget) => { setStack([entry(target)]); return true; }, []);
  /** true — открыт новый лист, false — возврат к уже открытому. */
  const push = (target: GuideTarget) => {
    const at = stack.findIndex((e) => same(e, target));
    if (at < 0) setStack((s) => [...s, entry(target)]);
    else stack[at + 1]?.back.current?.();
    return at < 0;
  };
  // Лист снят — сняты и все над ним; запись ищется по ключу: закрытия приходят по одному и в любом порядке.
  const close = useCallback((key: number) => setStack((s) => {
    const at = s.findIndex((e) => e.key === key);
    return at < 0 ? s : s.slice(0, at);
  }), []);
  /** Соседний лист на том же месте («Дальше: …» у фазы пути). */
  const replace = useCallback((key: number, id: string) => setStack((s) => s.map((e) => (e.key === key ? { ...e, id } : e))), []);
  return { stack, start, push, close, replace };
}
