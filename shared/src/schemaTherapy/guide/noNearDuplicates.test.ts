// Предложения одной записи справочника не повторяют друг друга почти дословно (храповик по записям).
import { describe, it, expect } from 'vitest';
import {
  buildConcernGuides,
  buildModeGuides,
  buildPhaseGuides,
  buildSchemaGuides,
  buildTechniqueGuides,
  practiceNotes,
} from './index';
import { sentencesOf, similarPairs } from './textSimilarity.test-helpers';
import type { Tr } from './types';

/** Записи, где остаток оправдан или лежит в чужой области: число пар, только вниз. */
const BASELINE: Record<string, number> = {
  // Карточка кризисной линии стоит у каждой из двух реплик: безопасность, №7.
  'practice:suicidal_thoughts': 1,
  // Два разных упражнения начинаются с одного заземления.
  'practice:group_techniques': 1,
  // Две стадии шаблона лежат в одной фазе ленты: подпись собирает templateSheets.ts из данных.
  'phase:template_general': 1,
  'phase:template_bpd24': 1,
};

const ty: Tr = (t) => t;
const vy: Tr = (_t, v) => v;

function sentences(value: unknown, key: string, out: string[]): void {
  if (typeof value === 'string') {
    if (key !== 'sources') out.push(...sentencesOf(value));
  } else if (Array.isArray(value)) {
    for (const v of value) sentences(v, key, out);
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) sentences(v, k, out);
  }
}

function entryKey(e: unknown, i: number): string {
  const r = e as Record<string, string | undefined>;
  return r.id ?? r.modeId ?? r.schemaId ?? r.title ?? String(i);
}

function counts(tr: Tr): Record<string, number> {
  const sections: [string, unknown[]][] = [
    ['mode', buildModeGuides(tr)],
    ['schema', buildSchemaGuides(tr)],
    ['technique', buildTechniqueGuides(tr)],
    ['concern', buildConcernGuides(tr)],
    ['practice', practiceNotes(tr)],
    ['phase', buildPhaseGuides(tr)],
  ];
  const out: Record<string, number> = {};
  for (const [name, entries] of sections)
    entries.forEach((e, i) => {
      const list: string[] = [];
      sentences(e, '', list);
      const n = similarPairs(list).length;
      if (n) out[`${name}:${entryKey(e, i)}`] = n;
    });
  return out;
}

describe('справочник без почти-дублей внутри записи', () => {
  const found = new Map<string, number>();
  for (const tr of [ty, vy])
    for (const [k, n] of Object.entries(counts(tr)))
      found.set(k, Math.max(found.get(k) ?? 0, n));

  it('нового почти-дубля нет', () => {
    const over = [...found].filter(([k, n]) => n > (BASELINE[k] ?? 0));
    expect(over).toEqual([]);
  });

  it('бейслайн не завышен: убрал повтор — убери и строку', () => {
    const stale = Object.entries(BASELINE).filter(
      ([k, n]) => (found.get(k) ?? 0) < n,
    );
    expect(stale).toEqual([]);
  });
});
