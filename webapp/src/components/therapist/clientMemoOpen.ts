import { useEffect } from 'react';
import type { TherapyClientSummary } from '../../api';
import type { ClientDetail } from './clientSheetTypes';
import { restoreDraft } from '../../../../shared/src/utils/useDraftAutosave';
import { clientRef, type ClientRefSource } from '../../../../shared/src/utils/clientRef';

/** Ключ черновика заметки «О клиенте» — код карточки (Т8): несохранённое переживает смену вкладки. */
export const memoDraftKey = (client: ClientRefSource) => `therapist_memo_draft_${clientRef(client)}`;
/** Ключ до кода — по id: такой черновик читается, пока ClientMemoCard не перенесёт его под код. */
export const legacyMemoDraftKey = (client: ClientRefSource) => `therapist_memo_draft_${String(client.telegramId)}`;

/** Текст несохранённого черновика: под кодом, иначе под старым ключом по id. */
export function restoreMemoDraft(client: ClientRefSource): string | undefined {
  return (restoreDraft<{ text: string }>(memoDraftKey(client)) ?? restoreDraft<{ text: string }>(legacyMemoDraftKey(client)))?.text;
}

/** Заметка раскрыта с порога: есть сохранённый текст или несохранённый черновик. */
export function memoStartsOpen(client: Pick<TherapyClientSummary, 'telegramId' | 'urlCode' | 'memo'>): boolean {
  const stored = client.memo ?? '';
  return stored !== '' || (restoreMemoDraft(client) ?? stored) !== stored;
}

/** Раскрыта ли «О клиенте» на «Обзоре» и как её раскрыть (из «⋯» шапки); раскрытие помнится за клиентом в detail —
 *  шапка и «Обзор» читают одно состояние. */
export function useMemoOpen(client: Pick<TherapyClientSummary, 'telegramId' | 'urlCode' | 'memo'>, detail: Pick<ClientDetail, 'memoOpenedFor' | 'setMemoOpenedFor'>): [boolean, () => void] {
  const { memoOpenedFor, setMemoOpenedFor } = detail;
  const open = memoOpenedFor === client.telegramId || memoStartsOpen(client);
  // Раскрытая остаётся раскрытой: стёрли текст и сохранили — поле и «Сохранено» на месте, а не сворачиваются в пункт меню.
  useEffect(() => { if (open && memoOpenedFor !== client.telegramId) setMemoOpenedFor(client.telegramId); }, [open, memoOpenedFor, client.telegramId, setMemoOpenedFor]);
  return [open, () => setMemoOpenedFor(client.telegramId)];
}
