import { STEVENS_TECHNIQUE_KEYS } from './session-work-technique-keys-stevens';
// Серверная копия ключей «Что делали» для групповых упражнений Райс и Фогель: сверка — session-work.sync.spec.ts.
export const REISS_TECHNIQUE_KEYS: Readonly<Record<string, readonly string[]>> =
  {
    'technique:detached_paper_masks': ['who', 'tried', 'felt', 'next'],
    'technique:boundary_walk_demo': ['line', 'answer', 'why', 'practice'],
    'technique:double_asking': ['moment', 'second', 'changed', 'need'],
  };

/** Хвост цепочки: Стивенс–Рёдигер и Райс–Фогель. */
export const STEVENS_REISS_TECHNIQUE_KEYS: Readonly<
  Record<string, readonly string[]>
> = { ...STEVENS_TECHNIQUE_KEYS, ...REISS_TECHNIQUE_KEYS };
