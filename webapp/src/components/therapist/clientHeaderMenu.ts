import type { TherapyClientSummary } from '../../api';
import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';
import type { ClientDetail } from './clientSheetTypes';

/** «⋯» шапки: тест и приглашение — по аккаунту; свёрнутую заметку и пустой концепт не предлагаем. */
export function clientMenuItems(
  client: TherapyClientSummary, detail: Pick<ClientDetail, 'setClientTab' | 'setShowAssign' | 'exportCopied' | 'exportEmpty' | 'handleExport'>,
  memo: { open: boolean; openMemo: () => void }, openInvite: () => void,
): { label: string; onClick: () => void }[] {
  const { setClientTab, setShowAssign, exportCopied, exportEmpty, handleExport } = detail;
  return [
    { label: 'Выдать задание', onClick: () => setShowAssign(true) },
    isVirtualClient(client) && { label: 'Пригласить в приложение', onClick: openInvite },
    !memo.open && { label: 'Добавить о клиенте', onClick: () => { memo.openMemo(); setClientTab('overview'); } },
    !isVirtualClient(client) && { label: 'Запросить тест на схемы', onClick: () => setClientTab('ysq') },
    !exportEmpty && { label: `Экспорт концептуализации${exportCopied ? ' ✓' : ''}`, onClick: handleExport },
  ].filter((x): x is { label: string; onClick: () => void } => !!x);
}
