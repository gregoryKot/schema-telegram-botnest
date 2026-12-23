import type { Viewport } from '@xyflow/react';
import { isRecord, readLocalJson } from '../../../../shared/src/utils/localJson';

function isViewport(v: unknown): v is Viewport {
  return isRecord(v) && [v.x, v.y, v.zoom].every((n) => typeof n === 'number' && Number.isFinite(n));
}

/** Сохранённый вид холста или null. */
export const readViewport = (key: string): Viewport | null => readLocalJson(key, isViewport, null);
