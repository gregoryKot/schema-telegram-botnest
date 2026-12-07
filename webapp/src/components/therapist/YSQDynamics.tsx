import { fmtDate } from '../../utils/format';
import type { YsqHistoryEntry } from '../../../../shared/src/apiTypes';
import { fmtDelta, type YsqRow } from './ysqRows';
import { buildYsqDynamics, type YsqPoint } from './ysqDynamicsRows';
import { GuideTerm } from './guide/GuideTerm';
import { BlankSection } from './blank/BlankSection';
import { BlankRow, BlankRows } from './blank/BlankRow';

const avgText = (p: YsqPoint) => String(p.avg).replace('.', ',');

/** Топ схем «было → стало»: средний балл 1–6 первого и последнего замера — та же мера, что в таблице и у клиента. */
export function YSQDynamics({ chronHist, top }: { chronHist: YsqHistoryEntry[]; top: YsqRow[] }) {
  const rows = buildYsqDynamics(chronHist, top);
  return (
    <BlankSection sign="horizon" title="Было → стало" meta="средний балл, первый и последний замер">
      <BlankRows>
        {rows.map(({ id, name, first, last, delta }) => (
          <BlankRow key={id}
            title={<GuideTerm kind="schema" id={id}>{name}</GuideTerm>}
            sub={!last ? '—' : first
              ? `${avgText(first)} → ${avgText(last)} · ${fmtDate(first.day)} → ${fmtDate(last.day)}`
              : `${avgText(last)} · ${fmtDate(last.day)}`}
            // Рост балла схемы — сигнал терапевту, поэтому акцент.
            right={delta == null ? '–' : `${delta > 0 ? '↑' : delta < 0 ? '↓' : '→'} ${fmtDelta(delta)}`}
            att={delta != null && delta > 0} />
        ))}
      </BlankRows>
    </BlankSection>
  );
}
