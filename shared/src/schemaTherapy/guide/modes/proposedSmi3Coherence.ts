import type { ModeGuideBuilder } from '../types';
import { smi3Sections } from './proposedSmi3Shared';

// Режимы SMI-3 на неофициальных схемах (#2079), табл. 1 [Мамали, 2026] и статья [Арнтц, 2021]. Уязвимые — работа как
// с Уязвимым Ребёнком; Притворщика статья только называет, базового режима и работы у его схем нет — раздел короче.
const KIND = 'уязвимый детский режим';
const category = (name: string, need: string) =>
  `В табл. 1 стоит в категории уязвимых детских режимов «${name}» — по потребности «${need}» [Мамали, 2026].`;
const COHERENCE = category('Растерянный Ребёнок', 'связность Я');
const ONE_CHILD =
  'В статье для обеих схем связности Я предложен один Растерянный Ребёнок; отдельный Оторванный Ребёнок для второй схемы — альтернатива, которую группа оставила проверить на данных [Арнтц, 2021].';
const ARNTZ = '[Арнтц, 2021]';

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
        'По статье это капитуляция перед схемой: уверенность, что несправедливость систематическая, и бессилие. Другим эту уверенность трудно понять; человек жалуется, косвенно показывает обиду, легко встаёт в роль жертвы [Арнтц, 2021].',
      ],
      cite: ARNTZ,
    },
    {
      modeId: 'confused_child',
      schemaIds: ['incoherent_identity'],
      kind: KIND,
      baseModeId: 'vulnerable_child',
      more: [
        COHERENCE,
        'Включённые схемы связности Я дают растерянность, отчуждение, экзистенциальную тревогу, чувство, что Я или мир распадаются [Арнтц, 2021].',
        ONE_CHILD,
      ],
      cite: ARNTZ,
    },
    {
      modeId: 'disconnected_child',
      schemaIds: ['incomprehensible_world'],
      kind: KIND,
      baseModeId: 'vulnerable_child',
      more: [
        COHERENCE,
        'К той же категории относится Растерянный Ребёнок: он связан с Несвязной идентичностью, а этот — с Непостижимым миром [Мамали, 2026].',
        ONE_CHILD,
      ],
      cite: ARNTZ,
    },
    {
      modeId: 'pretender',
      schemaIds: ['incoherent_identity', 'incomprehensible_world'],
      kind: 'копинг-инверсия',
      more: [
        'Инверсия живёт так, будто верно обратное схеме: здесь — будто с тем, кто человек и как устроен мир, всё ясно.',
        'В табл. 2 статьи режим только назван и связан с обеими схемами связности Я; описания и работы нет [Арнтц, 2021].',
      ],
      cite: ARNTZ,
    },
  ]);
