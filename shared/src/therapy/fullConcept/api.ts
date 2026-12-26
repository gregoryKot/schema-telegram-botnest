import type { FullConceptDoc } from './types';

/** Ответ GET и PUT /api/therapy/full-concept/:clientId. */
export interface FullConceptView {
  data: FullConceptDoc;
  /** updatedAt строки; null — документа ещё нет. Уходит обратно как baseVersion. */
  version: string | null;
  /** Шифротекст не прочитался: data пуст, запись отклоняется (409). */
  unreadable: boolean;
}
