/** Подпись группы в записи — одна для визитки и листа записи (правило №3); кегль, вес, разрядка, регистр — токены `--label-*` (index.css). */
export const fieldLabel: React.CSSProperties = {
  display: 'block', fontSize: 'var(--label-size)', fontWeight: 'var(--label-weight)', letterSpacing: 'var(--label-spacing)',
  textTransform: 'var(--label-transform)' as React.CSSProperties['textTransform'], color: 'var(--text-faint)', marginBottom: 'var(--label-gap)',
};
