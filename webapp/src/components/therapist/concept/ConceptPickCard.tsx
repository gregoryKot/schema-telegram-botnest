import { useState, type ReactNode } from 'react';

// Карточка выбора вида «Поля»: в покое — заголовок, счётчик и только выбранное; полный перечень
// (все схемы / все режимы / все запросы) раскрывает «Изменить», у пустой карточки — «Добавить».
// Открытый выбор сам не сворачивается: сняли последний чип — перечень остаётся под пальцем до «Готово».
// Одна механика на все карточки («Актуальные схемы», «Карта режимов», «Запрос из справочника»).
export function ConceptPickCard({
  title, sub, selected, editor, children, empty = false,
}: {
  title: string;
  sub: string;
  /** Ничего не выбрано: кнопка «Добавить» вместо «Изменить». */
  empty?: boolean;
  /** Выбранное, только показать. */
  selected: ReactNode;
  /** Полный выбор. */
  editor: ReactNode;
  /** Остаётся под выбранным в обоих видах. */
  children?: ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const action = editing ? 'Готово' : empty ? 'Добавить' : 'Изменить';
  return (
    <section className="tcp-pick">
      <div className="ds-head-row tcp-pick-head">
        <div className="tcp-pick-title">
          <h3 className="ds-h3">{title}</h3>
          <span className="ds-sub">{sub}</span>
        </div>
        <button
          type="button"
          className="ds-btn ds-btn--secondary"
          aria-expanded={editing}
          aria-label={`${action}: ${title}`}
          onClick={() => setEditing((v) => !v)}
        >
          {action}
        </button>
      </div>
      {editing ? editor : selected}
      {children}
    </section>
  );
}
