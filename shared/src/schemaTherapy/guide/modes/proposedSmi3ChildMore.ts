import type { ModeGuideBuilder } from '../types';
import { smi3Sections } from './proposedSmi3Shared';

// Детские режимы SMI-3, пачка 2 (#2079), табл. 1 [Мамали, 2026]. Victimized, Confused, Disconnected Child ждут своих
// схем (Несправедливость, Несвязная идентичность, Непостижимый мир) — в справочнике их нет, строка в docs/BACKLOG.md.
const KIND = 'уязвимый детский режим';
const PLAY =
  'В табл. 1 стоит среди уязвимых детских режимов потребности «спонтанность и игра» [Мамали, 2026].';
const STANDARDS_PAIR =
  'У схемы Жёсткие стандарты в табл. 1 два детских режима: Сверхстарательный и Не Дотягивающий Ребёнок. Чем они различаются, статья не пишет [Мамали, 2026].';

export const buildProposedSmi3ChildMoreGuides: ModeGuideBuilder = (tr) =>
  smi3Sections(tr, [
    {
      modeId: 'inhibited_child',
      schemaIds: ['emotional_inhibition'],
      kind: KIND,
      more: [PLAY],
    },
    {
      modeId: 'panicking_child',
      schemaIds: ['emotion_inhibition_fear'],
      kind: KIND,
      more: [PLAY],
    },
    {
      modeId: 'bad_child',
      schemaIds: ['punitiveness_self'],
      kind: KIND,
      more: [PLAY],
    },
    {
      modeId: 'over_diligent_child',
      schemaIds: ['unrelenting_standards'],
      kind: KIND,
      more: [PLAY, STANDARDS_PAIR],
    },
    {
      modeId: 'short_falling_child',
      schemaIds: ['unrelenting_standards'],
      kind: KIND,
      more: [PLAY, STANDARDS_PAIR],
    },
    {
      modeId: 'grandiose_child',
      schemaIds: ['entitlement'],
      kind: 'внешний несердитый детский режим',
      more: [
        'В табл. 1 стоит рядом с Избалованным Ребёнком: оба связаны с Привилегированностью. Уязвимого детского режима у этой схемы статья не называет [Мамали, 2026].',
      ],
    },
  ]);
