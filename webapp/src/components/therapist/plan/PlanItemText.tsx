/** Текст пункта плана: взят из справочника — кнопка, открывающая запись-источник; свой — обычный текст. */
export function PlanItemText({ text, onOpen }: { text: string; onOpen?: () => void }) {
  if (!onOpen) return <div className="pl-text">{text}</div>;
  return <button type="button" className="pl-text pl-text--link" title="Открыть в справочнике" onClick={onOpen}>{text}</button>;
}
