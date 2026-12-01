import { useEffect, useRef, useState, type ReactNode } from 'react';

// Карточка выбора вида «Поля»: в покое — заголовок, счётчик и только выбранное; полный перечень
// (все схемы / все режимы) раскрывает «Изменить». Пустой карточки нет: её заменяет кнопка «+ …»
// в «Коротко» (`request` растёт — перечень раскрывается и прокручивается к глазам). Открытый выбор сам не
// сворачивается: сняли последний чип — перечень остаётся под пальцем до «Готово».
// Одна механика на обе карточки («Актуальные схемы», «Карта режимов»).
export function ConceptPickCard({
  title, sub, selected, editor, children, empty = false, request = 0,
}: {
  title: string;
  sub: string;
  /** Ничего не выбрано: в покое карточки нет. */
  empty?: boolean;
  /** Номер нажатия «+ …» в «Коротко»; 0 — не нажимали. */
  request?: number;
  /** Выбранное, только показать. */
  selected: ReactNode;
  /** Полный выбор. */
  editor: ReactNode;
  /** Остаётся под выбранным в обоих видах (схемы за режимами). */
  children?: ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const ref = useRef<HTMLElement>(null);
  // Новое нажатие «+ …» раскрывает выбор прямо в рендере (без setState в эффекте), прокрутка — после него.
  const [seen, setSeen] = useState(0);
  if (request !== seen) {
    setSeen(request);
    if (request) setEditing(true);
  }
  useEffect(() => {
    if (seen) ref.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }, [seen]);
  if (empty && !editing) return null;
  return (
    <section ref={ref} className="tcp-pick">
      <div className="ds-head-row tcp-pick-head">
        <div className="tcp-pick-title">
          <h3 className="ds-h3">{title}</h3>
          <span className="ds-sub">{sub}</span>
        </div>
        <button
          type="button"
          className="ds-btn ds-btn--secondary"
          aria-expanded={editing}
          aria-label={`${editing ? 'Готово' : 'Изменить'}: ${title}`}
          onClick={() => setEditing((v) => !v)}
        >
          {editing ? 'Готово' : 'Изменить'}
        </button>
      </div>
      {editing ? editor : selected}
      {children}
    </section>
  );
}
