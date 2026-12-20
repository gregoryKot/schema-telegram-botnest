import { useEffect } from 'react';
import type { TherapyClientSummary } from '../../api';
import type { ClientDetail } from './clientSheetTypes';
import { restoreDraft } from '../../../../shared/src/utils/useDraftAutosave';
import { clientRef, type ClientRefSource } from '../../../../shared/src/utils/clientRef';

/** Ключ черновика заметки «О клиенте» — код карточки : несохранённое переживает смену вкладки. */
export const memoDraftKey = (client: ClientRefSource) => `therapist_memo_draft_${clientRef(client)}`;

/** Текст несохранённого черновика. */
export function restoreMemoDraft(client: ClientRefSource): string | undefined {
  return restoreDraft<{ text: string }>(memoDraftKey(client))?.text;
}

/** Заметка раскрыта с порога: есть сохранённый текст или несохранённый черновик. */
export function memoStartsOpen(client: Pick<TherapyClientSummary, 'urlCode' | 'memo'>): boolean {
  const stored = client.memo ?? '';
  return stored !== '' || (restoreMemoDraft(client) ?? stored) !== stored;
}

/** Раскрыта ли «О клиенте» на «Обзоре» и как её раскрыть (из «⋯» шапки); раскрытие помнится за клиентом в detail —
 *  шапка и «Обзор» читают одно состояние. */
export function useMemoOpen(client: Pick<TherapyClientSummary, 'urlCode' | 'memo'>, detail: Pick<ClientDetail, 'memoOpenedFor' | 'setMemoOpenedFor'>): [boolean, () => void] {
  const { memoOpenedFor, setMemoOpenedFor } = detail;
  const open = memoOpenedFor === client.urlCode || memoStartsOpen(client);
  // Раскрытая остаётся раскрытой: стёрли текст и сохранили — поле и «Сохранено» на месте, а не сворачиваются в пункт меню.
  useEffect(() => { if (open && memoOpenedFor !== client.urlCode) setMemoOpenedFor(client.urlCode); }, [open, memoOpenedFor, client.urlCode, setMemoOpenedFor]);
  return [open, () => setMemoOpenedFor(client.urlCode)];
}
