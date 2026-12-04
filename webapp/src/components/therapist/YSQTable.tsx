import type { CSSProperties } from 'react';
import '../../styles/therapist-ysq.css';
import { inkVars } from '../history/needInk';
import { GuideTerm } from './guide/GuideTerm';
import { TabFold } from './TabFold';
import { deltaClass, fmtDelta, splitYsqRows, type YsqRow } from './ysqRows';

// Таблица «Схемы» терапевта (стиль D): выраженные — в листе, полоса цветом данных потребности домена (inkVars);
// невыраженные — свёрткой, полоса серая. Средний балл и доля «5–6» — как у клиента в «Выраженных схемах».
function Row({ r, hasPrev }: { r: YsqRow; hasPrev: boolean }) {
  return (
    <div className={`ty-row${r.active ? ' is-active' : ''}`} style={inkVars(r.needId ?? '') as CSSProperties}>
      <span className="ty-name"><GuideTerm kind="schema" id={r.id}>{r.name}</GuideTerm></span>
      <div className="ty-bar">
        {r.prevBarPct != null && <div className="ty-bar-prev" style={{ width: `${r.prevBarPct}%` }} />}
        <div className="ty-bar-fill" style={{ width: `${r.barPct}%` }} />
      </div>
      <span className="ds-num ty-val">{r.avgLabel}</span>
      <span className="ty-pct">{r.pct}%</span>
      {hasPrev && <span className={`ty-delta ${deltaClass(r.delta)}`}>{fmtDelta(r.delta)}</span>}
    </div>
  );
}

export function YSQTable({ rows, hasPrev }: { rows: YsqRow[]; hasPrev: boolean }) {
  const { on, off } = splitYsqRows(rows);
  return (
    <div className={`ty${hasPrev ? ' ty--delta' : ''}`}>
      {on.length > 0 && (<>
        <div className="ty-row ty-head ds-label">
          <span>Выражены · {on.length}</span>
          <span className="ty-barcol">{hasPrev ? 'Сейчас и прошлый раз' : ''}</span>
          <span>Балл</span>
          <span title="Доля ответов «5» и «6»">5–6</span>
          {hasPrev && <span>Δ</span>}
        </div>
        <div className="ty-sheet">{on.map((r) => <Row key={r.id} r={r} hasPrev={hasPrev} />)}</div>
      </>)}
      {off.length > 0 && (
        <TabFold title="Не выражены" count={off.length} sub="ниже 4 из 6" defaultOpen={on.length === 0}>
          {off.map((r) => <Row key={r.id} r={r} hasPrev={hasPrev} />)}
        </TabFold>
      )}
      <p className="ty-note">Выражена — как у клиента: средний балл от 4 из 6 или больше половины ответов <span className="tb-nowrap">«5–6»</span>.</p>
    </div>
  );
}
