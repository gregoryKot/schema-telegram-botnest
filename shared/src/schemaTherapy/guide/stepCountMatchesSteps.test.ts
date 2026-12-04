// Число шагов в названии и сути записи равно числу пунктов `steps` (техника) или `points` (заметка).
import { describe, it, expect } from 'vitest';
import { buildTechniqueGuides, practiceNotes } from './index';
import type { Tr } from './types';

const ty: Tr = (t) => t;
const vy: Tr = (_t, v) => v;

const WORDS: Record<string, number> = {
  два: 2,
  две: 2,
  три: 3,
  четыре: 4,
  пять: 5,
  шесть: 6,
  семь: 7,
  восемь: 8,
  девять: 9,
};
const NUM = `(\\d+|${Object.keys(WORDS).join('|')})`;
const UNIT = '(?:шаг\\w*|этап\\w*)';
const COUNT = new RegExp(`(?<![\\w-])${NUM}\\s+${UNIT}`, 'gi');

/** Названные в тексте числа шагов («в четыре шага», «5 этапов»). */
export function namedStepCounts(text: string): number[] {
  return [...text.matchAll(COUNT)].map((m) => {
    const w = m[1].toLowerCase();
    return WORDS[w] ?? Number(w);
  });
}

/** Исключения: запись → причина, почему названное число не равно числу пунктов. */
const EXCEPTIONS: Record<string, string> = {
  'practice:romance_and_partner':
    'у Рёдигера шесть шагов, пункты заметки сжаты до пяти',
  'practice:mode_work_steps': 'у Янга семь шагов, пункты заметки сжаты до пяти',
};

function mismatches(
  kind: string,
  entries: { id: string; head: string; n: number }[],
): string[] {
  return entries.flatMap(({ id, head, n }) =>
    namedStepCounts(head)
      .filter((c) => c !== n && !EXCEPTIONS[`${kind}:${id}`])
      .map((c) => `${kind}:${id}: названо шагов ${c}, пунктов ${n}`),
  );
}

describe('образец: число шагов из текста', () => {
  it('слова и цифры', () => {
    expect(namedStepCounts('в четыре шага и 5 этапов')).toEqual([4, 5]);
  });
  it('контрольный образец: числа без шагов не считаются', () => {
    expect(namedStepCounts('три режима и пять минут')).toEqual([]);
  });
});

describe.each([
  ['ты', ty],
  ['вы', vy],
])('число шагов в заголовке, форма «%s»', (_n, tr) => {
  it('техники: name и summary против steps.length', () => {
    const list = buildTechniqueGuides(tr).map((t) => ({
      id: t.id,
      head: `${t.name}. ${t.summary}`,
      n: t.steps.length,
    }));
    expect(mismatches('technique', list)).toEqual([]);
  });
  it('заметки: title и summary против points.length', () => {
    const list = practiceNotes(tr).map((p) => ({
      id: p.id,
      head: `${p.title}. ${p.summary}`,
      n: p.points.length,
    }));
    expect(mismatches('practice', list)).toEqual([]);
  });
});
