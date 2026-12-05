import type { CSSProperties } from 'react';
import '../../styles/therapist-ysq.css';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { SignArt } from '../art/SignArt';
import { GuideTerm } from './guide/GuideTerm';
import { fmtDelta, type YsqRow } from './ysqRows';

// Плитка выраженной схемы: бумага домена, балл из 6, полоса с чертой прошлого раза, доля «5–6» и Δ к прошлому прохождению.
export function YsqCard({ r, hasPrev }: { r: YsqRow; hasPrev: boolean }) {
  return (
    <div className="pp-paper ty-card" style={{ '--h': r.look?.hue ?? ENTITY_LOOK.ysq.hue } as CSSProperties}>
      <div className="ty-eye">{r.look && <SignArt sign={r.look.sign} size="row" />}<span>{r.domainName}</span></div>
      <h4 className="ty-card-t"><GuideTerm kind="schema" id={r.id}>{r.name}</GuideTerm></h4>
      <span className="ty-num">{r.avgText}<small>из 6</small></span>
      <span className="ty-bar">
        {r.prevBarPct != null && <i className="ty-bar-prev" style={{ width: `${r.prevBarPct}%` }} />}
        <i className="ty-bar-fill" style={{ width: `${r.barPct}%` }} />
      </span>
      <span className="ty-foot">
        <span title="Доля ответов «5» и «6»">«5–6»: {r.pct}%</span>
        {hasPrev && r.delta != null && <span>{fmtDelta(r.delta)} к прошлому разу</span>}
      </span>
    </div>
  );
}
