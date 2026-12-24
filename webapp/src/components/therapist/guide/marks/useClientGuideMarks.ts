import { useCallback, type Dispatch, type SetStateAction } from 'react';
import { idle, useReportedData } from '../../../../hooks/useAsyncData';
import { api, type TherapyClientSummary } from '../../../../api';
import { clientDisplayName } from '../../../../../../shared/src/therapy/clientInitials';
import type { GuideMark } from '../../../../../../shared/src/therapy/guideMarks/guideMarksApi';

/** Клиент, из карточки которого открыт справочник: отметка сразу его, без выбора. */
export interface GuideMarkClient { id: string; name: string }

export interface ClientGuideMarks {
  client: GuideMarkClient;
  /** undefined — грузится, null — не загрузилось. */
  marks: GuideMark[] | null | undefined;
  setMarks: Dispatch<SetStateAction<GuideMark[] | null | undefined>>;
  /** Перечитать отметки (после листа справочника, где их добавляли). */
  reload: () => void;
}

/** Отметки клиента (GET /api/therapy/guide-marks/:clientId); без клиента — ничего не грузит. */
export function useClientGuideMarks(client?: GuideMarkClient): ClientGuideMarks | undefined {
  const id = client?.id;
  const fetcher = useCallback(async (): Promise<GuideMark[]> => (id == null ? idle() : (await api.getGuideMarks(id)).marks), [id]);
  const { data, failed, reload, setData: setMarks } = useReportedData<GuideMark[] | null | undefined>('therapist.guideMarks', fetcher, undefined, id);
  // Сбой повторного чтения оставляет прежние отметки; «не загрузилось» — только без них.
  const marks = data === undefined && failed ? null : data;
  return client && { client, marks, setMarks, reload: () => void reload() };
}

/** Клиент карточки для отметок: id и подпись, как в списке клиентов. */
export function guideMarkClient(c: TherapyClientSummary | null | undefined): GuideMarkClient | undefined {
  return c ? { id: c.urlCode, name: clientDisplayName(c) } : undefined;
}
