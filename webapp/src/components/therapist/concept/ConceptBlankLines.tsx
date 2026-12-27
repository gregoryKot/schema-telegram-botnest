import { FoldText } from '../FoldText';

interface Props { lines: string[]; length: number; title: string; big: boolean; onEdit: () => void }

/** Записанный текст раздела бланка: нажатие открывает правку, длинный свёрнут. */
export function ConceptBlankLines({ lines, length, title, big, onEdit }: Props) {
  return (
    <FoldText length={length} what={title}>
      <button type="button" className="tcp-blank-tap" aria-label={`Изменить: ${title}`} onClick={onEdit}>
        {big
          ? <span className="tcp-blank-big">{lines.join('\n')}</span>
          : lines.map((l, i) => <span key={i} className="tcp-blank-line">{l}</span>)}
      </button>
    </FoldText>
  );
}
