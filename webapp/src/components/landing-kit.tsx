// Shared component primitives for landing pages (LandingPage — терапевт,
// ProductLandingPage — продукт). Tokens/hooks live in ./landing-kit-hooks.

// ─── Button – single source for all CTAs ─────────────────────────────────────
// Вид варианта и наведение — классы .lk-btn* в index.css: инлайн-цвет перебил бы :hover.
// Радиус — ступень карточки шкалы --r-*: капсула только у чипов (#1619, п.3).
type BtnVariant = 'primary' | 'ghost' | 'dark';
type BtnSize = 'sm' | 'md' | 'lg';
const BTN_PAD: Record<BtnSize, string> = { sm: '8px 18px', md: '13px 24px', lg: '15px 30px' };
const BTN_FS:  Record<BtnSize, string> = { sm: '0.8125rem', md: '0.875rem', lg: '0.9375rem' };

export function Btn({
  children, variant = 'primary', size = 'md',
  href, onClick, type = 'button', full = false, disabled = false, style, newTab,
}: {
  children: React.ReactNode;
  variant?: BtnVariant;
  size?: BtnSize;
  href?: string;
  onClick?: () => void;
  type?: 'button' | 'submit';
  full?: boolean;
  disabled?: boolean;
  style?: React.CSSProperties;
  /** Override new-tab behaviour. Defaults to true for http links, false for relative. */
  newTab?: boolean;
}) {
  const className = `lk-btn lk-btn--${variant}${disabled ? ' is-disabled' : ''}`;
  const css: React.CSSProperties = {
    padding: BTN_PAD[size], fontSize: BTN_FS[size],
    borderRadius: 'var(--r-12)',
    width: full ? '100%' : undefined,
    ...style,
  };
  if (href) {
    const ext = href.startsWith('http');
    const openNewTab = newTab !== undefined ? newTab : ext;
    return <a href={href} target={openNewTab ? '_blank' : undefined} rel={ext ? 'noopener noreferrer' : undefined}
      className={className} style={css}>{children}</a>;
  }
  return <button type={type} onClick={onClick} disabled={disabled} className={className} style={css}>{children}</button>;
}
