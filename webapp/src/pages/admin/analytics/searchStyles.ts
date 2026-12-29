import type { CSSProperties } from 'react';

// Стили вкладки «Поиск и роботы»: таблицы, подписи, заголовки секций.

export const faint: CSSProperties = { font: 'var(--type-caption)', color: 'var(--text-sub)' };

export const table: CSSProperties = { width: '100%', borderCollapse: 'collapse', font: 'var(--type-caption)' };
export const th: CSSProperties = {
  font: 'var(--type-action)', color: 'var(--text-sub)',
  textAlign: 'right', padding: '8px 0 8px 12px', verticalAlign: 'bottom',
};
export const td: CSSProperties = { padding: '12px 0 12px 12px', borderTop: '1px solid var(--line)', textAlign: 'right', verticalAlign: 'top' };
export const rowName: CSSProperties = { font: 'var(--type-row)', color: 'var(--text)', textAlign: 'left', paddingLeft: 0 };
export const bigNum: CSSProperties = { font: 'var(--type-section)', color: 'var(--text)', display: 'block' };
