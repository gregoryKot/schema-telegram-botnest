import type { TechniqueGuide, TechniqueGuideBuilder } from '../types';
import { TECHNIQUE_BUILDERS as BASE } from './allArntz';
import { SIMPSON_MORE_A } from './simpsonTechniqueMoreA';
import { SIMPSON_MORE_B } from './simpsonTechniqueMoreB';
import { SIMPSON_MORE_MAP } from './simpsonTechniqueMoreMap';

const MORE = { ...SIMPSON_MORE_A, ...SIMPSON_MORE_B, ...SIMPSON_MORE_MAP };

const chapters = (texts: string[]): string => {
  const ch = new Set<number>();
  for (const t of texts)
    for (const m of t.matchAll(/\[Симпсон, гл\. ([^\]]+)\]/g))
      for (const n of m[1].split(','))
        if (/^\s*\d+\s*$/.test(n)) ch.add(Number(n));
  return `[Симпсон, гл. ${[...ch].sort((a, b) => a - b).join(', ')}]`;
};

const withSimpson = (t: TechniqueGuide): TechniqueGuide => {
  const extra = MORE[t.id];
  return extra
    ? {
        ...t,
        more: [...(t.more ?? []), ...extra],
        sources: `${t.sources}, ${chapters(extra)}`,
      }
    : t;
};

/** Техники с дополнениями Симпсон (РПП, гл. 3–5) поверх Арнтц: файлы техник не растут. */
export const TECHNIQUE_BUILDERS: TechniqueGuideBuilder[] = BASE.map(
  (build) => (tr) => build(tr).map(withSimpson),
);
