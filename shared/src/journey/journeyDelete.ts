// Удаление записи «Моего пути» (правило №3): только упражнения с собственным DELETE-роутом.
import { useCallback, useState } from 'react';
import type { JourneyItem } from './journeyMeta';
import type { JourneyDeletableType } from '../share/analytics';
import { trackEntryDeleted } from '../analytics/trackEntryDeleted';

// Рантайм-значения JourneyDeletableType (analytics.ts).
export const JOURNEY_DELETABLE_TYPES = [
  'belief_check',
  'phrase_check',
  'letter',
  'flashcard',
] as const satisfies readonly JourneyDeletableType[];

export function isJourneyDeletable(type: string): type is JourneyDeletableType {
  return (JOURNEY_DELETABLE_TYPES as readonly string[]).includes(type);
}

// Минимальный структурный тип api-клиента.
export interface JourneyDeleteApi {
  deleteBeliefCheck(id: number): Promise<unknown>;
  deletePhraseCheck(id: number): Promise<unknown>;
  deleteLetter(id: number): Promise<unknown>;
  deleteFlashcard(id: number): Promise<unknown>;
  trackEvent(name: string, meta?: Record<string, unknown>): void;
}

function callDelete(
  api: JourneyDeleteApi,
  type: JourneyDeletableType,
  id: number,
): Promise<unknown> {
  switch (type) {
    case 'belief_check':
      return api.deleteBeliefCheck(id);
    case 'phrase_check':
      return api.deletePhraseCheck(id);
    case 'letter':
      return api.deleteLetter(id);
    case 'flashcard':
      return api.deleteFlashcard(id);
  }
}

export interface JourneyDeleteState {
  busy: boolean;
  failed: boolean;
  remove: (item: JourneyItem) => void;
}

/**
 * remove() на успехе шлёт событие и onDeleted; на неудаче запись остаётся, failed = true.
 * Сбой события успешное удаление не отменяет (№8).
 */
export function useJourneyDelete(
  api: JourneyDeleteApi,
  onDeleted: () => void,
): JourneyDeleteState {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const remove = useCallback(
    (item: JourneyItem) => {
      if (busy || !item.id || !isJourneyDeletable(item.type)) return;
      const type = item.type;
      const id = item.id;
      setBusy(true);
      setFailed(false);
      callDelete(api, type, id)
        .then(() => {
          trackEntryDeleted(api, type);
          setBusy(false);
          onDeleted();
        })
        .catch(() => {
          setBusy(false);
          setFailed(true);
        });
    },
    [api, busy, onDeleted],
  );

  return { busy, failed, remove };
}
