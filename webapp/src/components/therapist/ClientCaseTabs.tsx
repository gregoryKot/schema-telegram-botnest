import type { ClientDetail } from './clientSheetTypes';
import { CASE_TABS, clientTabAccess } from './clientTabModel';
import { LineTabs } from '../LineTabs';

/** Второй ряд внутри «Схем и плана». */
export function ClientCaseTabs({ detail }: { detail: ClientDetail }) {
  const { test } = clientTabAccess(detail);
  return (
    <LineTabs tabs={CASE_TABS.filter(([id]) => id !== 'ysq' || test).map(([id, label]) => ({ id, label }))}
      value={detail.clientTab} onPick={detail.setClientTab} label="Схемы и план" look="scroll" className="tk-subtabs" />
  );
}
