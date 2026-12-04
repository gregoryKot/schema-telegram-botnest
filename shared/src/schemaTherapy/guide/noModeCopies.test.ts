// Предложение не повторяется почти дословно в записях разных режимов (храповик по парам режимов).
import { describe, it, expect } from 'vitest';
import { buildModeGuides } from './index';
import {
  normalizeWords,
  sentencesOf,
  similarPairs,
} from './textSimilarity.test-helpers';
import type { Tr } from './types';

/** Копия считается с этой похожести и от этого числа слов: короткие формулы повторяются законно. */
const COPY = 0.8;
const COPY_WORDS = 8;

/** Пары режимов с общим текстом: число совпавших предложений, только вниз. */
const BASELINE: Record<string, number> = {
  // Задание «Критик или забота?» и мысль «в Критике есть здоровая часть» — один текст на три критикующих режима.
  'demanding_critic~guilt_critic': 3,
  'demanding_critic~punitive_critic': 5,
  'guilt_critic~punitive_critic': 3,
  // Один образец Арнтц (гл. 2.1.3) на оба режима капитуляции.
  'compliant_surrenderer~helpless_surrenderer': 3,
  // Интервью режима на стуле — один приём Арнтц (5.3.1) в двух режимах копинга.
  'angry_protector~overcontroller': 1,
};

type S = { mode: string; text: string };

function collect(v: unknown, key: string, mode: string, out: S[]): void {
  if (typeof v === 'string') {
    if (key === 'sources') return;
    for (const s of sentencesOf(v))
      if (normalizeWords(s).length >= COPY_WORDS) out.push({ mode, text: s });
  } else if (Array.isArray(v)) {
    for (const x of v) collect(x, key, mode, out);
  } else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) collect(x, k, mode, out);
  }
}

function counts(tr: Tr): Record<string, number> {
  const all: S[] = [];
  for (const m of buildModeGuides(tr)) collect(m, '', m.modeId, all);
  const out: Record<string, number> = {};
  for (const [i, j] of similarPairs(
    all.map((s) => s.text),
    COPY,
  )) {
    if (all[i].mode === all[j].mode) continue;
    const key = [all[i].mode, all[j].mode].sort().join('~');
    out[key] = (out[key] ?? 0) + 1;
  }
  return out;
}

describe('копии предложений между режимами', () => {
  const found = new Map<string, number>();
  for (const tr of [((t) => t) as Tr, ((_t, v) => v) as Tr])
    for (const [k, n] of Object.entries(counts(tr)))
      found.set(k, Math.max(found.get(k) ?? 0, n));
  const base = (k: string) => BASELINE[k.split('~').sort().join('~')] ?? 0;

  it('новой копии между режимами нет', () => {
    expect([...found].filter(([k, n]) => n > base(k))).toEqual([]);
  });

  it('бейслайн не завышен: убрал копию — опусти число', () => {
    const stale = Object.entries(BASELINE).filter(
      ([k, n]) => (found.get(k) ?? 0) < n,
    );
    expect(stale).toEqual([]);
  });
});
