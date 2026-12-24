import { useCallback } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api } from '../../api';
import { planCountLabel, practiceCountLabel } from '../../../../shared/src/quickActions/catalogCountLabels';

const NEED_IDS = ['attachment', 'autonomy', 'expression', 'play', 'limits'];

export interface CatalogCounts {
  /** null — ещё не загрузилось или сбой: цифру не выдумываем. */
  practices: number | null;
  plans: number | null;
}

/** Подпись счётчика в строке «Каталога»: те же слова, что в «Инструментах» (toolRows). */
export function catalogCountLabel(kind: 'practices' | 'plans', count: number | null): string | null {
  if (count === null) return null;
  return kind === 'practices' ? practiceCountLabel(count) : planCountLabel(count);
}

/** Подзаголовок строки «Каталога»: «5 действий · пояснение»; без цифры и на пустом — только пояснение. */
export function catalogRowSub(kind: 'practices' | 'plans', count: number | null, staticSub: string): string {
  const label = count === 0 ? null : catalogCountLabel(kind, count);
  return label ? `${label} · ${staticSub}` : staticSub;
}

/** Сколько своих действий «Что питает» по всем потребностям и планов за 30 дней — из реальных данных. */
const NOT_LOADED: CatalogCounts = { practices: null, plans: null };
const settle = <T>(load: () => Promise<T>) => Promise.resolve().then(load).then(v => v, () => null);
export function useCatalogCounts(): CatalogCounts {
  const fetcher = useCallback(async (): Promise<CatalogCounts> => {
    const [practices, plans] = await Promise.all([
      settle(() => Promise.all(NEED_IDS.map(id => api.getPractices(id))).then(r => r.reduce((n, a) => n + a.length, 0))),
      settle(() => api.getPlanHistory(30).then(p => p.length)),
    ]);
    return { practices, plans };
  }, []);
  return useAsyncData(fetcher, NOT_LOADED).data;
}
