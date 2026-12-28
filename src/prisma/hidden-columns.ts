import type { Prisma } from '@prisma/client';

/** Служебный ключ повтора (create-once.ts) не уходит ни в ответы, ни в выгрузку. */
export const HIDDEN_REQUEST_KEY = {
  schemaDiaryEntry: { requestKey: true },
  modeDiaryEntry: { requestKey: true },
  userPractice: { requestKey: true },
  practicePlan: { requestKey: true },
  userBeliefCheck: { requestKey: true },
  userLetter: { requestKey: true },
  userFlashcard: { requestKey: true },
  userPhraseCheck: { requestKey: true },
  userSelfAnswer: { requestKey: true },
} satisfies Prisma.GlobalOmitConfig;
