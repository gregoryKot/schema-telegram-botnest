import { useEffect } from 'react';
import type { TherapyClientSummary } from '../../api';
import type { ClientDetail } from './clientSheetTypes';
import { restoreDraft } from '../../../../shared/src/utils/useDraftAutosave';

/** Ключ черновика заметки «О клиенте»: несохранённое переживает смену вкладки. */
export const memoDraftKey = (client: Pick<TherapyClientSummary, 'telegramId'>) => `therapist_memo_draft_${client.telegramId}`;

/** Заметка раскрыта с порога: есть сохранённый текст или несохранённый черновик. */
export function memoStartsOpen(client: Pick<TherapyClientSummary, 'telegramId' | 'memo'>): boolean {
  const stored = client.memo ?? '';
  return stored !== '' || (restoreDraft<{ text: string }>(memoDraftKey(client))?.text ?? stored) !== stored;
}

/** Раскрыта ли «О клиенте» на «Обзоре» и как её раскрыть (из «⋯» шапки); раскрытие помнится за клиентом в detail —
 *  шапка и «Обзор» читают одно состояние. */
export function useMemoOpen(client: Pick<TherapyClientSummary, 'telegramId' | 'memo'>, detail: Pick<ClientDetail, 'memoOpenedFor' | 'setMemoOpenedFor'>): [boolean, () => void] {
  const { memoOpenedFor, setMemoOpenedFor } = detail;
  const open = memoOpenedFor === client.telegramId || memoStartsOpen(client);
  // Раскрытая остаётся раскрытой: стёрли текст и сохранили — поле и «Сохранено» на месте, а не сворачиваются в пункт меню.
  useEffect(() => { if (open && memoOpenedFor !== client.telegramId) setMemoOpenedFor(client.telegramId); }, [open, memoOpenedFor, client.telegramId, setMemoOpenedFor]);
  return [open, () => setMemoOpenedFor(client.telegramId)];
}
