/** Пустой раздел «Обзора» одной тихой строкой с одним действием: «Заданий нет · Дать задание». */
export function OverviewQuietLine({ text, action, onAction }: { text: string; action: string; onAction: () => void }) {
  return (
    <p className="ov-quiet">
      <span>{text}</span><i aria-hidden="true" />
      <button type="button" className="ds-link" onClick={onAction}>{action}</button>
    </p>
  );
}
