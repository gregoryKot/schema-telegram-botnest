import type { CSSProperties, ReactNode } from 'react';

export interface BlankRowProps {
  /** Слева: знак, плашка-знак, дата со знаком. */
  lead?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  /** Справа мелким: срок, тип записи, число. */
  right?: ReactNode;
  /** Внимание (просрочено): правое значение акцентным цветом. */
  att?: boolean;
  /** Сделано: заголовок бледнее. */
  done?: boolean;
  /** Строка ведёт куда-то — это кнопка с зоной нажатия ≥44. */
  onClick?: () => void;
}

/** Строка «бланка»: волосяной разделитель сверху, lead · заголовок с подписью · правое значение. */
export function BlankRow({ lead, title, sub, right, att, done, onClick }: BlankRowProps) {
  const cls = `tcp-row${done ? ' is-done' : ''}${lead ? '' : ' tcp-row--nolead'}`;
  const body = (
    <>
      {lead && <span className="tcp-row-lead">{lead}</span>}
      <span><b>{title}</b>{sub && <span className="tcp-row-sub">{sub}</span>}</span>
      {right != null && <span className={`tcp-row-r${att ? ' is-att' : ''}`}>{right}</span>}
    </>
  );
  return onClick
    ? <button type="button" className={`${cls} tcp-row--tap`} onClick={onClick}>{body}</button>
    : <div className={cls}>{body}</div>;
}

export const BlankRows = ({ children }: { children: ReactNode }) => <div className="tcp-rows">{children}</div>;

/** Плашка-знак 44×44 на мягкой бумаге оттенка `hue` (PAPER_HUE): lead строки задания. */
export const BlankChip = ({ hue, children }: { hue: number; children: ReactNode }) => (
  <span className="pp-paper tcp-chip" style={{ '--h': hue } as CSSProperties}>{children}</span>
);
