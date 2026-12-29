import type { SelectHTMLAttributes } from 'react';

/** Выпадающий список панели редактора: поле Книги и её шеврон вместо системной стрелки. */
export function PanelSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="mm2-select">
      <select {...props} className="ds-input" />
      <span className="ds-fold-chev" aria-hidden="true" />
    </span>
  );
}
