// Форма локальной копии YSQ (черновик и итог) — проверка перед использованием.
import { isRecord } from '../utils/localJson';

// Число, а не QUESTIONS.length: модуль грузится на старте, тексты вопросов — нет (сверка в тесте).
export const YSQ_ANSWERS_COUNT = 116;

export interface SavedAnswers {
  answers: number[];
  page?: number;
  date?: string;
  /** Дата итога в ответе сервера; в локальной копии это date. */
  completedAt?: string;
  /** false — сервер этого ещё не видел; нет поля — запись старой версии. */
  synced?: boolean;
  /** Когда дан последний незалитый ответ (мс). */
  at?: number;
  /** Тест начат заново: прежние ответы с сервера не подмешивать. */
  fresh?: boolean;
}

export function isSavedAnswers(v: unknown): v is SavedAnswers {
  return (
    isRecord(v) &&
    Array.isArray(v.answers) &&
    v.answers.length === YSQ_ANSWERS_COUNT &&
    v.answers.every((a) => typeof a === 'number') &&
    (v.page === undefined || typeof v.page === 'number') &&
    (v.date === undefined || typeof v.date === 'string') &&
    (v.completedAt === undefined || typeof v.completedAt === 'string')
  );
}
