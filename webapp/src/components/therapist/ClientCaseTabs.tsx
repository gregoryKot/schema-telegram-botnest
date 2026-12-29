import type { ClientDetail } from './clientSheetTypes';
import { CASE_ROW_END, CASE_TABS, clientTabAccess } from './clientTabModel';
import { shapeOf } from './shapeMemory';
import { LineTabs } from '../LineTabs';

/** Второй ряд внутри «Схем и плана». */
export function ClientCaseTabs({ detail }: { detail: ClientDetail }) {
  const { test } = clientTabAccess(detail);
  // «⋯» концептуализации приходит порталом вместе с данными: место держит такая же, если в прошлый раз была.
  const waitMenu = detail.tabLoading && (shapeOf('head')?.b.filter((b) => b.t === '⋯').length ?? 0) > 1;
  return (
    <div className="tk-subrow">
      <LineTabs tabs={CASE_TABS.filter(([id]) => id !== 'ysq' || test).map(([id, label]) => ({ id, label }))}
        value={detail.clientTab} onPick={detail.setClientTab} label="Схемы и план" look="scroll" className="tk-subtabs" />
      <div id={CASE_ROW_END} className="tk-subrow-end">{waitMenu && <span className="ds-btn ds-btn--icon" aria-hidden="true">⋯</span>}</div>
    </div>
  );
}
