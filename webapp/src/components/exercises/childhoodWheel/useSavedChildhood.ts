import { useMemo } from 'react';
import { useReportedData } from '../../../hooks/useAsyncData';
import { api } from '../../../api';
import {
  readSavedRatings,
  type ChildhoodRatings,
} from '../../../../../shared/src/childhoodWheel/childhoodWheel';

export type SavedChildhood =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; ratings: ChildhoodRatings; hasSaved: boolean };

type SavedRatings = ReturnType<typeof readSavedRatings>;
const fetchSaved = async () => readSavedRatings(await api.getChildhoodRatings());

/**
 * Сохранённое колесо детства с сервера. Колесо не показывает ползунки,
 * пока ответ не пришёл: иначе экран стартовал бы с пятёрок и «Посмотреть
 * результат» перезаписал бы настоящие ответы середины шкалы (потеря данных).
 */
export function useSavedChildhood() {
  const { data, failed, retry } = useReportedData<SavedRatings | null>('childhoodWheel.saved', fetchSaved, null);
  const state = useMemo<SavedChildhood>(
    () => (failed ? { status: 'error' } : data ? { status: 'ready', ...data } : { status: 'loading' }),
    [data, failed],
  );
  return { state, retry };
}
