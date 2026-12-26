import { useState, type CSSProperties, type ReactNode } from 'react';
import type { SignKey } from '../../../../../shared/src/theme/entityLook';
import { PaperMark } from '../../../sections/guide/GuidePaperMark';

// Плитка «Запроса и целей» — бумажная карточка своего оттенка со знаком, как «Потребности» справочника: в покое — выбранное
// или текст, «Изменить» (у пустой — «Добавить») раскрывает выбор или поле на месте, «Готово» сворачивает.
// Открытый выбор сам не сворачивается: сняли последний чип — перечень остаётся под пальцем до «Готово».
export function ConceptPickCard({
  title, hue, sign, selected, editor, children, empty = false, startOpen = false, onEditing,
}: {
  title: string;
  hue: number;
  sign: SignKey;
  /** Ничего не выбрано или не написано: кнопка «Добавить» вместо «Изменить». */
  empty?: boolean;
  startOpen?: boolean; onEditing?: (open: boolean) => void;
  /** Выбранное или текст, только показать. */
  selected: ReactNode;
  /** Выбор или поле. */
  editor: ReactNode;
  /** Под выбранным в обоих видах: откуда это. */
  children?: ReactNode;
}) {
  const [editing, setEditing] = useState(startOpen);
  const action = editing ? 'Готово' : empty ? 'Добавить' : 'Изменить';
  return (
    <section className="pp-paper tcp-tile" style={{ '--h': hue } as CSSProperties} aria-label={title}>
      <div className="tcp-tile-head">
        <PaperMark sign={sign} />
        <h3 className="tcp-tile-title">{title}</h3>
        <button type="button" className="ds-link tcp-tile-act" aria-expanded={editing} aria-label={`${action}: ${title}`} onClick={() => { setEditing(!editing); onEditing?.(!editing); }}>
          {action}
        </button>
      </div>
      <div className="tcp-tile-body">
        {editing ? editor : selected}
        {children}
      </div>
    </section>
  );
}
