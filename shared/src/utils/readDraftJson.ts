// Конверт черновика из localStorage; поля data потребитель читает с дефолтами.
import type { DiaryDraft } from './drafts';
import { isRecord, readLocalJson } from './localJson';

function isDraft<T>(v: unknown): v is DiaryDraft<T> {
  return isRecord(v) && typeof v.startedAt === 'string' && isRecord(v.data);
}

export function readDraftJson<T>(key: string): DiaryDraft<T> | null {
  return readLocalJson(key, isDraft<T>, null);
}
