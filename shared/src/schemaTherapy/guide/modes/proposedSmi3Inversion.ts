import type { ModeGuideBuilder } from '../types';
import { smi3Sections, type Smi3Spec } from './proposedSmi3Shared';

// Копинг-инверсии SMI-3, пачка 4 (#2079): по одной на схему, табл. 1 [Мамали, 2026]. Инверсия живёт так,
// будто верно обратное схеме; работа — в разделе схемы, её гиперкомпенсация — пунктом «Подробнее».
const inversion = (
  modeId: string,
  more: string[] = [],
): Smi3Spec => ({
  modeId,
  kind: 'копинг-инверсия',
  more,
});

export const buildProposedSmi3InversionGuides: ModeGuideBuilder = (tr) =>
  smi3Sections(tr, [
    inversion('daredevil'),
    inversion('emotional_daredevil'),
    inversion('slacker'),
    inversion('over_merciful'),
    inversion('self_permissive'),
    inversion('over_humble', [
      'Пример пункта опросника — человеку кажется неуместным гордиться собой [Мамали, 2026].',
    ]),
    inversion('emotional_excessiveness'),
    inversion('winner', [
      'Пример пункта опросника — проигрыш объясняется невезением или нечестной системой [Мамали, 2026].',
    ]),
  ]);
