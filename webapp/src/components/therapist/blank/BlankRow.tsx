import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';

export interface BlankRowProps {
  lead?: ReactNode; // слева: знак, плашка-знак, дата со знаком
  title: ReactNode;
  sub?: ReactNode;
  right?: ReactNode; // справа мелким: срок, тип записи, число
  att?: boolean; // внимание (просрочено): правое значение акцентным цветом
  done?: boolean; // сделано: заголовок бледнее
  actions?: ReactNode; // кнопки строки: ячейка после `right`, на узком экране — строкой под текстом; без `onClick`
  onClick?: () => void; // строка ведёт куда-то — это кнопка с зоной нажатия ≥44
  className?: string;
  rowProps?: HTMLAttributes<HTMLElement>; // у кнопки — aria-*, у обычной строки — перетаскивание
}

/** Строка «бланка»: волосяной разделитель сверху, lead · заголовок с подписью · правое значение. */
export function BlankRow({ lead, title, sub, right, att, done, actions, onClick, className, rowProps }: BlankRowProps) {
  const cls = ['tcp-row', className, done && 'is-done', !lead && 'tcp-row--nolead', actions && 'tcp-row--acts'].filter(Boolean).join(' ');
  const body = (
    <>
      {lead && <span className="tcp-row-lead">{lead}</span>}
      <span><b>{title}</b>{sub && <span className="tcp-row-sub">{sub}</span>}</span>
      {right != null && <span className={`tcp-row-r${att ? ' is-att' : ''}`}>{right}</span>}
      {actions && <span className="tcp-row-acts">{actions}</span>}
    </>
  );
  return onClick
    ? <button type="button" {...rowProps} className={`${cls} tcp-row--tap`} onClick={onClick}>{body}</button>
    : <div {...rowProps} className={cls}>{body}</div>;
}

export const BlankRows = ({ children }: { children: ReactNode }) => <div className="tcp-rows">{children}</div>;

/** Плашка-знак 44×44 на мягкой бумаге оттенка `hue` (PAPER_HUE): lead строки задания. */
export const BlankChip = ({ hue, children }: { hue: number; children: ReactNode }) => (
  <span className="pp-paper tcp-chip" style={{ '--h': hue } as CSSProperties}>{children}</span>
);
