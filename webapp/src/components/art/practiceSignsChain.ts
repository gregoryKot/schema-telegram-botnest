import type { GuideSign } from './guideSignsModel';
import { COUPLES_PRACTICE_NOTE_SIGN } from './practiceSignsCouples';
import { REISS_PRACTICE_NOTE_SIGN } from './practiceSignsReiss';

/** Знаки «Для терапевта» книг о парах и группе по Райс: хвост общей таблицы. */
export const COUPLES_REISS_PRACTICE_NOTE_SIGN: Record<string, GuideSign> = {
  ...COUPLES_PRACTICE_NOTE_SIGN,
  ...REISS_PRACTICE_NOTE_SIGN,
};
