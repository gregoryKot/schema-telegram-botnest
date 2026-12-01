import type { TechniqueGuide, TechniqueGuideBuilder } from '../types';
import type { TechniqueId } from '../techniqueIds';
import { TECHNIQUE_BUILDERS as BASE } from './allArntz';
import { SIMPSON_MORE_A } from './simpsonTechniqueMoreA';
import { SIMPSON_MORE_B } from './simpsonTechniqueMoreB';
import { SIMPSON_MORE_MAP } from './simpsonTechniqueMoreMap';
import { SIMPSON_MORE_V7 } from './simpsonV/v7';
import { SIMPSON_MORE_V8 } from './simpsonV/v8';
import { SIMPSON_MORE_V9 } from './simpsonV/v9';
import { SIMPSON_MORE_G10 } from './simpsonG/g10';
import { SIMPSON_MORE_G11 } from './simpsonG/g11';
import { SIMPSON_MORE_G12 } from './simpsonG/g12';
import { SIMPSON_MORE_D13 } from './simpsonD/d13';
import { SIMPSON_MORE_D14 } from './simpsonD/d14';
import { SIMPSON_MORE_D15 } from './simpsonD/d15';
import { SIMPSON_MORE_Z22 } from './simpsonZ/z22';
import { SIMPSON_MORE_Z23 } from './simpsonZ/z23';
import { SIMPSON_MORE_Z24 } from './simpsonZ/z24';
import { SIMPSON_MORE_I25 } from './simpsonI/i25';
import { SIMPSON_MORE_I26 } from './simpsonI/i26';
import { SIMPSON_MORE_I27 } from './simpsonI/i27';
import { SIMPSON_MORE_K28 } from './simpsonK/k28';
import { SIMPSON_MORE_K29 } from './simpsonK/k29';
import { SIMPSON_MORE_K30 } from './simpsonK/k30';
import { SIMPSON_MORE_E16 } from './simpsonE/e16';
import { SIMPSON_MORE_E17 } from './simpsonE/e17';
import { SIMPSON_MORE_E18 } from './simpsonE/e18';
import { SIMPSON_MORE_J19 } from './simpsonJ/j19';
import { SIMPSON_MORE_J20 } from './simpsonJ/j20';
import { SIMPSON_MORE_J21 } from './simpsonJ/j21';
import { SIMPSON_MORE_L31 } from './simpsonL/l31';
import { SIMPSON_MORE_L32 } from './simpsonL/l32';

const MORE: Partial<Record<TechniqueId, string[]>> = {};
for (const part of [
  SIMPSON_MORE_A,
  SIMPSON_MORE_B,
  SIMPSON_MORE_MAP,
  SIMPSON_MORE_V7,
  SIMPSON_MORE_V8,
  SIMPSON_MORE_V9,
  SIMPSON_MORE_G10,
  SIMPSON_MORE_G11,
  SIMPSON_MORE_G12,
  SIMPSON_MORE_D13,
  SIMPSON_MORE_D14,
  SIMPSON_MORE_D15,
  SIMPSON_MORE_Z22,
  SIMPSON_MORE_Z23,
  SIMPSON_MORE_Z24,
  SIMPSON_MORE_I25,
  SIMPSON_MORE_I26,
  SIMPSON_MORE_I27,
  SIMPSON_MORE_E16,
  SIMPSON_MORE_E17,
  SIMPSON_MORE_E18,
  SIMPSON_MORE_K28,
  SIMPSON_MORE_K29,
  SIMPSON_MORE_K30,
  SIMPSON_MORE_J19,
  SIMPSON_MORE_J20,
  SIMPSON_MORE_J21,
  SIMPSON_MORE_L31,
  SIMPSON_MORE_L32,
])
  for (const [id, add] of Object.entries(part))
    MORE[id as TechniqueId] = [...(MORE[id as TechniqueId] ?? []), ...add];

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
