// Shared inline style objects for all admin panel sections.
export const card: React.CSSProperties = {
  background: 'var(--bg-rail)', border: '1px solid var(--line)', borderRadius: 'var(--r-14)', padding: 20, marginBottom: 16,
};
export const btn: React.CSSProperties = {
  padding: '9px 16px', fontSize: '0.875rem', fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer',
  background: 'var(--accent)', color: 'var(--on-accent)', border: 'none', borderRadius: 'var(--r-10)',
};
export const btnGhost: React.CSSProperties = {
  ...btn, background: 'transparent', color: 'var(--text-sub)', border: '1.5px solid var(--line-strong)',
};

/** Подпись карточки: мелкие заглавные. */
export const eyebrow: React.CSSProperties = {
  fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-sub)', margin: '0 0 12px',
};
