import type { ModeGuideBuilder } from '../types';
import { smi3Sections } from './proposedSmi3Shared';

// Детские режимы SMI-3, пачка 2 (#2079), табл. 1 [Мамали, 2026]. Режимы неофициальных схем — proposedSmi3Coherence.ts.
const KIND = 'уязвимый детский режим';
const PLAY =
  'В табл. 1 режим отнесён к уязвимым детским режимам потребности «спонтанность и игра» [Мамали, 2026].';
const STANDARDS_PAIR =
  'У схемы Жёсткие стандарты в табл. 1 два детских режима: Сверхстарательный и Не Дотягивающий Ребёнок. Чем они различаются, статья не объясняет [Мамали, 2026].';

export const buildProposedSmi3ChildMoreGuides: ModeGuideBuilder = (tr) =>
  smi3Sections(tr, [
    {
      modeId: 'inhibited_child',
      kind: KIND,
      more: [PLAY],
    },
    {
      modeId: 'panicking_child',
      kind: KIND,
      more: [PLAY],
    },
    {
      modeId: 'bad_child',
      kind: KIND,
      more: [PLAY],
    },
    {
      modeId: 'over_diligent_child',
      kind: KIND,
      more: [PLAY, STANDARDS_PAIR],
    },
    {
      modeId: 'short_falling_child',
      kind: KIND,
      more: [PLAY, STANDARDS_PAIR],
    },
    {
      modeId: 'grandiose_child',
      kind: 'внешний несердитый детский режим',
      more: [
        'В табл. 1 Грандиозный Ребёнок стоит рядом с Избалованным: оба связаны с Привилегированностью. Уязвимого детского режима у этой схемы статья не называет [Мамали, 2026].',
      ],
    },
  ]);
