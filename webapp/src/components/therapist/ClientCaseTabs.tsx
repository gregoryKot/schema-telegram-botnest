import type { ClientDetail } from './clientSheetTypes';
import { CASE_ROW_END, CASE_TABS, clientTabAccess } from './clientTabModel';
import { LineTabs } from '../LineTabs';

/** Второй ряд внутри «Схем и плана». */
export function ClientCaseTabs({ detail }: { detail: ClientDetail }) {
  const { test } = clientTabAccess(detail);
  return (
    <div className="tk-subrow">
      <LineTabs tabs={CASE_TABS.filter(([id]) => id !== 'ysq' || test).map(([id, label]) => ({ id, label }))}
        value={detail.clientTab} onPick={detail.setClientTab} label="Схемы и план" look="scroll" className="tk-subtabs" />
      <div id={CASE_ROW_END} className="tk-subrow-end" />
    </div>
  );
}
