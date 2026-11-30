import type { ModeGuide, ModeGuideBuilder } from '../types';
import { withBooks as withReissBooks } from './reissModesWrap';
import { EATING_SIMPSON_CHILD_COPING } from './eatingModesSimpson';
import { EATING_SIMPSON_OVERCOMP } from './eatingModesSimpsonOc';

const ADD = { ...EATING_SIMPSON_CHILD_COPING, ...EATING_SIMPSON_OVERCOMP };
const MARK = /\[Симпсон, гл\. ([^\]]+)\]/g;

/** Метка источников из глав, названных в добавленных абзацах. */
const mark = (texts: string[]): string => {
  const ch = new Set<number>();
  for (const t of texts)
    for (const m of t.matchAll(MARK))
      for (const n of m[1].split(','))
        if (/^\s*\d+\s*$/.test(n)) ch.add(Number(n));
  return `[Симпсон, гл. ${[...ch].sort((a, b) => a - b).join(', ')}]`;
};

const apply = (g: ModeGuide): ModeGuide => {
  const add = ADD[g.modeId];
  if (!add) return g;
  const have = [...g.techniques, ...(g.moreTechniques ?? [])];
  const extra = (add.moreTechniques ?? []).filter((t) => !have.includes(t));
  return {
    ...g,
    more: [...(g.more ?? []), ...add.more],
    moreTechniques: extra.length
      ? [...(g.moreTechniques ?? []), ...extra]
      : g.moreTechniques,
    sources: `${g.sources}, ${mark(add.more)}`,
  };
};

/** Режимы при РПП по Симпсон (гл. 4–5, 10) поверх книг Райс, Кахьи и Луз: файлы режимов не растут. */
export const withBooks = (builders: ModeGuideBuilder[]): ModeGuideBuilder[] =>
  withReissBooks(builders).map((build) => (tr) => build(tr).map(apply));
