import type { TherapyClientSummary } from '../../api';
import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';
import type { ClientDetail } from './clientSheetTypes';

interface Props {
  selectedClient: TherapyClientSummary;
  detail: Pick<ClientDetail, 'setClientTab' | 'exportCopied' | 'exportEmpty' | 'handleExport'>;
  /** Заметка «О клиенте» свёрнута — ряд предлагает её добавить; раскрыта — пункта нет. */
  onAddMemo?: () => void;
  /** Пустой «Обзор»: первым пунктом — переход к концептуализации. */
  onFillConcept?: () => void;
}

/** Редкие действия «Обзора» — один тихий ряд внизу колонки вместо ссылок в трёх местах. Офлайн-клиенту тест
 *  не запросить, пустой концепт не экспортируется; пунктов нет — нет и ряда. */
export function ClientOverviewActions({ selectedClient, detail, onAddMemo, onFillConcept }: Props) {
  const { setClientTab, exportCopied, exportEmpty, handleExport } = detail;
  const canYsq = !isVirtualClient(selectedClient);
  if (!onAddMemo && !onFillConcept && !canYsq && exportEmpty) return null;
  return (
    <section className="pp-block tk-leaf tk-acts" aria-label="Ещё действия">
      {onFillConcept && <button type="button" className="ds-link" onClick={onFillConcept}>+ Заполнить концептуализацию</button>}
      {onAddMemo && <button type="button" className="ds-link" onClick={onAddMemo}>+ Добавить о клиенте</button>}
      {canYsq && <button type="button" className="ds-link" onClick={() => setClientTab('ysq')}>Запросить тест на схемы</button>}
      {!exportEmpty && <button type="button" className="ds-link" onClick={handleExport}>Экспорт концепта{exportCopied ? ' ✓' : ''}</button>}
    </section>
  );
}
