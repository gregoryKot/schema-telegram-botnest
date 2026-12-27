import type { TherapyClientSummary } from '../../api';
import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';
import type { ClientDetail } from './clientSheetTypes';

/** Действия «⋯» шапки: задание, приглашение офлайн-клиента, «Добавить о клиенте» (пока заметка свёрнута), тест на
 *  схемы (офлайн-клиенту не запросить), экспорт концепта (пустой не экспортируется). */
export function clientMenuItems(
  client: TherapyClientSummary,
  detail: Pick<ClientDetail, 'setClientTab' | 'setShowAssign' | 'exportCopied' | 'exportEmpty' | 'handleExport'>,
  memo: { open: boolean; openMemo: () => void },
  openInvite: () => void,
): { label: string; onClick: () => void }[] {
  const { setClientTab, setShowAssign, exportCopied, exportEmpty, handleExport } = detail;
  const virtual = isVirtualClient(client);
  return [
    { label: 'Выдать задание', onClick: () => setShowAssign(true) },
    virtual && { label: 'Пригласить в приложение', onClick: openInvite },
    !memo.open && { label: 'Добавить о клиенте', onClick: () => { memo.openMemo(); setClientTab('overview'); } },
    !virtual && { label: 'Запросить тест на схемы', onClick: () => setClientTab('ysq') },
    !exportEmpty && { label: `Экспорт концепта${exportCopied ? ' ✓' : ''}`, onClick: handleExport },
  ].filter((x): x is { label: string; onClick: () => void } => !!x);
}
