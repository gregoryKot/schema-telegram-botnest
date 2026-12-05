/** Тихая строка-оговорка под блоком листа: откуда взят текст блока (тексты — guideNotes.ts). */
export function GuideNote({ text }: { text: string }) {
  return <p className="ds-sub gd-note">{text}</p>;
}
