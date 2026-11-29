import type { ModeGuideBuilder } from '../types';
import { luzMark, mergeLuz } from '../luzMerge';
import { LUZ_CHILD_COPING } from './luzChildCoping';
import { LUZ_CHILD_MODES } from './luzChildModes';

const ADD = mergeLuz(LUZ_CHILD_MODES, LUZ_CHILD_COPING);

/** Детские дополнения [Луз] в «Подробнее» режимов: файлы самих режимов не растут. */
export const withLuzChild = (
  builders: ModeGuideBuilder[],
): ModeGuideBuilder[] =>
  builders.map(
    (build) => (tr) =>
      build(tr).map((g) => {
        const add = ADD[g.modeId];
        if (!add) return g;
        return {
          ...g,
          more: [...(g.more ?? []), ...add],
          sources: luzMark(g.sources, add),
        };
      }),
  );
