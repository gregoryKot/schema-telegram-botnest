import type { TherapyClientSummary } from '../../api';
import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';
import type { ClientDetail } from './clientSheetTypes';

/** Редкие действия карточки для «⋯» шапки: «Добавить о клиенте» (пока заметка свёрнута), тест на схемы (офлайн-клиенту
 *  не запросить), экспорт концепта (пустой не экспортируется). */
export function clientMenuItems(
  client: TherapyClientSummary,
  detail: Pick<ClientDetail, 'setClientTab' | 'exportCopied' | 'exportEmpty' | 'handleExport'>,
  memo: { open: boolean; openMemo: () => void },
): { label: string; onClick: () => void }[] {
  const { setClientTab, exportCopied, exportEmpty, handleExport } = detail;
  return [
    !memo.open && { label: 'Добавить о клиенте', onClick: () => { memo.openMemo(); setClientTab('overview'); } },
    !isVirtualClient(client) && { label: 'Запросить тест на схемы', onClick: () => setClientTab('ysq') },
    !exportEmpty && { label: `Экспорт концепта${exportCopied ? ' ✓' : ''}`, onClick: handleExport },
  ].filter((x): x is { label: string; onClick: () => void } => !!x);
}
