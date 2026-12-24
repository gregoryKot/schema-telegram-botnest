import { useCallback } from 'react';
import { idle, useReportedData } from '../../hooks/useAsyncData';
import { api } from '../../api';
import { EMPTY_NOTES_PAGE, hiddenCount } from '../../../../shared/src/therapy/notesPage';
import { sessionWorkEntries } from '../../../../shared/src/therapy/sessionWork/sessionJournal';
import type { SessionWorkEntry } from '../../../../shared/src/therapy/sessionWork/types';
import type { ClientDetail } from './clientSheetTypes';

/**
 * Пункты «Что делали» всех сессий клиента — для журнала «На сессиях» и листа
 * техники. Показанные заметки карточка уже держит; ручку пунктов зовём, только
 * когда у клиента есть более ранние записи, которых страница заметок не отдала,
 * и заново — когда число записей изменилось. `failed` — ранние не загрузились.
 */
export function useSessionWork(detail: Pick<ClientDetail, 'selectedClient' | 'notesPage'>) {
  const page = detail.notesPage ?? EMPTY_NOTES_PAGE; // в тестах вкладок карточка бывает без заметок
  const clientId = detail.selectedClient?.urlCode;
  const key = clientId != null && hiddenCount(page) > 0 ? `${clientId}:${page.total}` : null;
  const fetcher = useCallback(
    async (): Promise<SessionWorkEntry[]> => (key === null || clientId == null ? idle() : (await api.getSessionWork(clientId)).entries),
    [key, clientId],
  );
  const { data, failed } = useReportedData<SessionWorkEntry[] | null>('therapist.sessionWork', fetcher, null, key);
  return {
    entries: sessionWorkEntries(page, data),
    failed: key !== null && failed,
  };
}
