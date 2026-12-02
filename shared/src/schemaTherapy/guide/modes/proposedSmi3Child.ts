import type { ModeGuideBuilder } from '../types';
import { smi3Sections } from './proposedSmi3Shared';

// Уязвимые детские режимы SMI-3, пачка 1 (#2079): по одному на схему, табл. 1 [Мамали, 2026].
const KIND = 'уязвимый детский режим';
const need = (domain: string) =>
  `В табл. 1 стоит среди уязвимых детских режимов потребности «${domain}» [Мамали, 2026].`;
const SAFETY = need('безопасность и забота');
const AUTONOMY = need('автономия, компетентность и идентичность');
const FREEDOM = need('свобода выражать потребности, мнения и чувства');
const PLAY = need('спонтанность и игра');

export const buildProposedSmi3ChildGuides: ModeGuideBuilder = (tr) =>
  smi3Sections(tr, [
    {
      modeId: 'alienated_child',
      schemaId: 'social_isolation',
      kind: KIND,
      more: [
        SAFETY,
        'Не путать с Одиноким Ребёнком: в табл. 1 тот связан с Эмоциональной депривацией, а этот — с Социальной отчуждённостью [Мамали, 2026].',
      ],
    },
    {
      modeId: 'anxious_child',
      schemaId: 'vulnerability',
      kind: KIND,
      more: [AUTONOMY],
    },
    {
      modeId: 'non_individualized_child',
      schemaId: 'enmeshment',
      kind: KIND,
      more: [AUTONOMY],
    },
    {
      modeId: 'failed_child',
      schemaId: 'failure',
      kind: KIND,
      more: [AUTONOMY],
    },
    {
      modeId: 'intimidated_child',
      schemaId: 'subjugation',
      kind: KIND,
      more: [FREEDOM],
    },
    {
      modeId: 'parentified_child',
      schemaId: 'self_sacrifice',
      kind: KIND,
      more: [FREEDOM],
    },
    {
      modeId: 'attention_demanding_child',
      schemaId: 'approval_seeking',
      kind: KIND,
      more: [
        FREEDOM,
        'Не путать с Ищущим Внимания и Одобрения: тот в табл. 1 — копинг-инверсия, а этот — уязвимый детский режим [Мамали, 2026].',
      ],
    },
    {
      modeId: 'pessimistic_child',
      schemaId: 'negativity',
      kind: KIND,
      more: [PLAY],
    },
  ]);
