// Объяснения вопросов и вымышленный пример. Ключ есть у каждого вопроса (FcQuestion.help),
// Record по ключам не даёт завести вопрос без объяснения и примера.
import type { FcNeedId, FcSphereId } from '../../../../../../shared/src/therapy/fullConcept/ids';
import type { FcChapterKey } from '../../../../../../shared/src/therapy/fullConcept/types';

export type FcHelpKey =
  | 'person' | 'reason' | 'impression' | 'diagnosis'
  | `sphere-${FcSphereId}` | 'problems'
  | 'childhood' | `need-${FcNeedId}` | 'temperament' | 'culture'
  | 'schemas' | 'schema'
  | 'happy' | 'healthy' | 'children' | 'child' | 'critics' | 'critic' | 'copings' | 'coping'
  | 'cycle'
  | 'reactions' | 'mine' | 'alliance' | 'bond'
  | 'goals' | 'goal';

export interface FcHelp {
  /** Всегда на виду под вопросом: как отвечать, одной строкой. */
  hint: string;
  why: string;
  how: string[];
}

/** Объяснение прямо в вопросе («Концептуализация по вопросам»); пример вымышленный. */
export interface FcOwnHelp extends FcHelp { example: string }

/** Только для показа: в документ, «Весь случай», печать и текст не попадает. */
export interface FcExample {
  chapter: FcChapterKey;
  title: string;
  /** Подпись строки и ответ. */
  lines: [string, string][];
  /** Как ответ связан с другими главами. */
  link?: string;
}
