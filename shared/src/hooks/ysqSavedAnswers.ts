// Форма локальной копии YSQ (черновик и итог) — проверка перед использованием.
import { isRecord } from '../utils/localJson';
import { QUESTIONS } from './ysqQuestions';

export interface SavedAnswers {
  answers: number[];
  page?: number;
  date?: string;
}

export function isSavedAnswers(v: unknown): v is SavedAnswers {
  return (
    isRecord(v) &&
    Array.isArray(v.answers) &&
    v.answers.length === QUESTIONS.length &&
    v.answers.every((a) => typeof a === 'number') &&
    (v.page === undefined || typeof v.page === 'number') &&
    (v.date === undefined || typeof v.date === 'string')
  );
}
