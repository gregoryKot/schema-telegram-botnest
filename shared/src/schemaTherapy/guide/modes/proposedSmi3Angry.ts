import type { ModeGuideBuilder } from '../types';
import { smi3Sections } from './proposedSmi3Shared';

// Пачка 3 SMI-3 (#2079), табл. 1 [Мамали, 2026]: сердитые детские режимы (работа — как с Сердитым Ребёнком), режим
// Критика, направленный на других, и инверсия Недоверия. Pretender ждёт своих схем — строка в docs/BACKLOG.md.
const ANGRY = 'сердитый детский режим';
const CATEGORY =
  'Сердитые детские режимы табл. 1 делятся на четыре категории по виду гнева и поведению: Сердитый, Разъярённый, Бунтующий и Дующийся Ребёнок [Мамали, 2026].';

export const buildProposedSmi3AngryGuides: ModeGuideBuilder = (tr) =>
  smi3Sections(tr, [
    {
      modeId: 'aggrieved_child',
      schemaIds: ['self_sacrifice'],
      kind: ANGRY,
      baseModeId: 'angry_child',
      more: [CATEGORY],
    },
    {
      modeId: 'protesting_child',
      schemaIds: ['punitiveness_self'],
      kind: ANGRY,
      baseModeId: 'angry_child',
      more: [CATEGORY],
    },
    {
      modeId: 'rebellious_child',
      schemaIds: ['enmeshment', 'subjugation', 'unrelenting_standards'],
      kind: ANGRY,
      baseModeId: 'angry_child',
      more: [
        CATEGORY,
        'Не путать с Бунтарём: у Эдвардса тот — копинг гиперкомпенсации, а Бунтующий Ребёнок в табл. 1 — сердитый детский режим [Мамали, 2026].',
      ],
    },
    {
      modeId: 'sulking_child',
      schemaIds: [
        'enmeshment',
        'insufficient_self_control',
        'approval_seeking',
        'unrelenting_standards',
        'punitiveness_self',
      ],
      kind: ANGRY,
      baseModeId: 'angry_child',
      more: [CATEGORY],
    },
    {
      modeId: 'punitive_lecturer',
      schemaIds: ['punitiveness_others'],
      kind: 'режим Критика (в табл. 1 — нормативный, «родительский» режим)',
      more: [
        'Пример пункта опросника — человек указывает другим на их недостатки. Карающий Критик в табл. 1 связан с Пунитивностью на себя, а этот — с Пунитивностью на других: строгость обращена наружу [Мамали, 2026].',
      ],
    },
    {
      modeId: 'idealizer',
      schemaIds: ['mistrust'],
      kind: 'копинг-инверсия',
      more: [
        'Вторая связанная схема по табл. 1 — Несправедливость: в справочнике её пока нет [Мамали, 2026].',
        'Цель — реалистичное доверие, а не подозрительность.',
      ],
    },
  ]);
