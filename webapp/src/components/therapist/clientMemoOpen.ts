import { useState } from 'react';
import type { TherapyClientSummary, UserId } from '../../api';
import { restoreDraft } from '../../../../shared/src/utils/useDraftAutosave';

/** Ключ черновика заметки «О клиенте»: несохранённое переживает смену вкладки. */
export const memoDraftKey = (client: Pick<TherapyClientSummary, 'telegramId'>) => `therapist_memo_draft_${client.telegramId}`;

/** Заметка раскрыта с порога: есть сохранённый текст или несохранённый черновик. */
export function memoStartsOpen(client: Pick<TherapyClientSummary, 'telegramId' | 'memo'>): boolean {
  const stored = client.memo ?? '';
  return stored !== '' || (restoreDraft<{ text: string }>(memoDraftKey(client))?.text ?? stored) !== stored;
}

/** Раскрыта ли «О клиенте» на «Обзоре» и как её раскрыть из ряда действий; раскрытие помнится за клиентом. */
export function useMemoOpen(client: Pick<TherapyClientSummary, 'telegramId' | 'memo'>): [boolean, () => void] {
  const [openedFor, setOpenedFor] = useState<UserId | null>(null);
  return [openedFor === client.telegramId || memoStartsOpen(client), () => setOpenedFor(client.telegramId)];
}
