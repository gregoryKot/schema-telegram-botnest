import type { ModeGuideBuilder } from '../types';
import { smi3Sections, type Smi3Spec } from './proposedSmi3Shared';

// Копинг-инверсии SMI-3, пачка 4 (#2079): по одной на схему, табл. 1 [Мамали, 2026]. Инверсия живёт так,
// будто верно обратное схеме; работа — из раздела схемы, её гиперкомпенсация — пунктом «Подробнее».
const inversion = (
  modeId: string,
  schemaId: string,
  more: string[] = [],
): Smi3Spec => ({
  modeId,
  schemaIds: [schemaId],
  kind: 'копинг-инверсия',
  more,
});

export const buildProposedSmi3InversionGuides: ModeGuideBuilder = (tr) =>
  smi3Sections(tr, [
    inversion('daredevil', 'vulnerability'),
    inversion('emotional_daredevil', 'emotion_inhibition_fear'),
    inversion('slacker', 'unrelenting_standards'),
    inversion('over_merciful', 'punitiveness_others'),
    inversion('self_permissive', 'punitiveness_self'),
    inversion('over_humble', 'entitlement', [
      'Пример пункта опросника — человеку кажется неуместным гордиться собой [Мамали, 2026].',
    ]),
    inversion('emotional_excessiveness', 'emotional_inhibition'),
    inversion('winner', 'failure', [
      'Пример пункта опросника — проигрыш объясняется невезением или нечестной системой [Мамали, 2026].',
    ]),
  ]);
