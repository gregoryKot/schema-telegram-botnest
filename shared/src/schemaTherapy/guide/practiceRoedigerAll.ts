import type { PracticeNotesBuilder } from './types';
import { buildPracticeModelRoedigerPda } from './practiceModelRoedigerPda';
import { buildPracticeSessionRoediger } from './practiceSessionRoediger';
import { buildPracticeProcessesRoediger } from './practiceProcessesRoediger';

/** «Для терапевта» по Рёдигеру одним куском для practice.ts: полюса потребностей, баланс сессии, шесть процессов, стабилизация. */
export const buildPracticeRoedigerAll: PracticeNotesBuilder = (tr) => [
  ...buildPracticeModelRoedigerPda(tr),
  ...buildPracticeSessionRoediger(tr),
  ...buildPracticeProcessesRoediger(tr),
];
