import type { ModeGuideBuilder } from '../types';
import { smi3Sections } from './proposedSmi3Shared';

// Режимы SMI-3 на неофициальных схемах (#2079), табл. 1 [Мамали, 2026]. Уязвимые — работа как с Уязвимым Ребёнком;
// у Притворщика базового режима нет, а у его схем нет работы — раздел короче.
const KIND = 'уязвимый детский режим';
const category = (name: string, need: string) =>
  `В табл. 1 стоит в категории уязвимых детских режимов «${name}» — по потребности «${need}» [Мамали, 2026].`;
const COHERENCE = category('Растерянный Ребёнок', 'связность Я');

export const buildProposedSmi3CoherenceGuides: ModeGuideBuilder = (tr) =>
  smi3Sections(tr, [
    {
      modeId: 'victimized_child',
      schemaIds: ['unfairness'],
      kind: KIND,
      baseModeId: 'vulnerable_child',
      more: [
        category('Ребёнок-Жертва', 'справедливость'),
        'Главная эмоция в ответ на несправедливость — гнев [Мамали, 2026].',
      ],
    },
    {
      modeId: 'confused_child',
      schemaIds: ['incoherent_identity'],
      kind: KIND,
      baseModeId: 'vulnerable_child',
      more: [COHERENCE],
    },
    {
      modeId: 'disconnected_child',
      schemaIds: ['incomprehensible_world'],
      kind: KIND,
      baseModeId: 'vulnerable_child',
      more: [
        COHERENCE,
        'К той же категории относится Растерянный Ребёнок: он связан с Несвязной идентичностью, а этот — с Непостижимым миром [Мамали, 2026].',
      ],
    },
    {
      modeId: 'pretender',
      schemaIds: ['incoherent_identity', 'incomprehensible_world'],
      kind: 'копинг-инверсия',
      more: [
        'Инверсия живёт так, будто верно обратное схеме: здесь — будто с тем, кто человек и как устроен мир, всё ясно.',
      ],
    },
  ]);
