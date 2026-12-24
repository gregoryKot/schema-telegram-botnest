// Обёртка отдельных страниц записи на визитке (/booking/paid, /booking/manage,
// /book): фон и токены сайта без шапки лендинга. Одна точка для всех — чтобы
// страница по ссылке и экран после оплаты не разъезжались видом.
export const page: React.CSSProperties = {
  // #root is a flex row — fill it (flex:1 + width:100%), else the column shrinks
  // to content width and pins left on desktop.
  flex: 1, width: '100%', boxSizing: 'border-box',
  color: 'var(--text)', display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-start',
};
export const h1: React.CSSProperties = { fontFamily: 'var(--serif)', fontSize: 'clamp(1.625rem,6vw,2.5rem)', fontWeight: 800, lineHeight: 1.1, letterSpacing: '-.02em', margin: '0 0 14px' };
export const sub: React.CSSProperties = { fontSize: '0.9375rem', color: 'var(--text-sub)', lineHeight: 1.7, margin: '0 0 24px' };
export const backLink: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', minHeight: 44, marginTop: 20, fontSize: '0.8125rem', color: 'var(--text-faint)', textDecoration: 'none' }; // 44 — палец (QA мобильной 2026-11, М1)
