import type { ModeGuideBuilder } from '../types';
import { smi3Sections } from './proposedSmi3Shared';

// Пачка 3 SMI-3 (#2079), табл. 1 [Мамали, 2026]: сердитые детские режимы (работа — как с Сердитым Ребёнком), режим
// Критика, направленный на других, и инверсия Недоверия. Pretender — в proposedSmi3Coherence.ts.
const ANGRY = 'сердитый детский режим';
const CATEGORY =
  'В табл. 1 сердитые детские режимы делятся на четыре категории по виду гнева и поведению: Сердитый, Разъярённый, Бунтующий и Дующийся Ребёнок [Мамали, 2026].';

export const buildProposedSmi3AngryGuides: ModeGuideBuilder = (tr) =>
  smi3Sections(tr, [
    {
      modeId: 'aggrieved_child',
      kind: ANGRY,
      baseModeId: 'angry_child',
      more: [CATEGORY],
    },
    {
      modeId: 'protesting_child',
      kind: ANGRY,
      baseModeId: 'angry_child',
      more: [CATEGORY],
    },
    {
      modeId: 'rebellious_child',
      kind: ANGRY,
      baseModeId: 'angry_child',
      cite: '[Эдвардс, 2022]',
      more: [
        CATEGORY,
        'Не путать с Бунтарём: у Эдвардса тот — копинг гиперкомпенсации [Эдвардс, 2022], а Бунтующий Ребёнок в табл. 1 — сердитый детский режим [Мамали, 2026].',
      ],
    },
    {
      modeId: 'sulking_child',
      kind: ANGRY,
      baseModeId: 'angry_child',
      more: [CATEGORY],
    },
    {
      modeId: 'punitive_lecturer',
      kind: 'режим Критика (в табл. 1 — нормативный, «родительский» режим)',
      more: [
        'Пример пункта опросника: человек указывает другим на их недостатки.\nКарающий Критик в табл. 1 связан с Пунитивностью на себя, а Обличающий Критик — с Пунитивностью на других: строгость обращена наружу [Мамали, 2026].',
      ],
    },
    {
      modeId: 'idealizer',
      kind: 'копинг-инверсия',
      more: ['Цель — реалистичное доверие, а не подозрительность.'],
    },
  ]);
