/** Тихая строка «Текст · Действие →» на «Обзоре»: ответ или приглашение без заголовка и рамки. */
export function OverviewLine({ text, action, onAction }: { text: string; action: string; onAction: () => void }) {
  return (
    <div className="ov2-line">
      <span className="ds-sub">{text}<span aria-hidden="true"> · </span></span>
      <button type="button" className="ds-link ov2-act" onClick={onAction}>{action}</button>
    </div>
  );
}
