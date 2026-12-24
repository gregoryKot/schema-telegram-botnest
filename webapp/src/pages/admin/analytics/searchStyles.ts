import type { CSSProperties } from 'react';

// Стили вкладки «Поиск и роботы»: таблицы, подписи, заголовки секций.

export const serif: CSSProperties = { fontFamily: 'var(--serif)', color: 'var(--text)' };
export const faint: CSSProperties = { fontSize: '0.8125rem', color: 'var(--text-sub)' };
export const eb: CSSProperties = {
  fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-sub)', margin: '0 0 10px',
};

export const table: CSSProperties = { width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' };
export const th: CSSProperties = {
  fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-sub)',
  textAlign: 'right', padding: '6px 0 8px', borderBottom: '1px solid var(--line-strong)', verticalAlign: 'bottom',
};
export const td: CSSProperties = { padding: '10px 0', borderBottom: '1px solid var(--line)', textAlign: 'right', verticalAlign: 'top' };
export const rowName: CSSProperties = { ...serif, fontSize: '0.9375rem', fontWeight: 600, textAlign: 'left' };
export const bigNum: CSSProperties = { ...serif, fontSize: '1.25rem', fontWeight: 600, display: 'block', lineHeight: 1.1 };
