// Аватар — буква в тонком кольце: один вид у профиля, терапевта, клиентов и сайдбара.
// Размер — size (s 32, m 48, l 80; ds-parts.css); нет буквы (имя не задано) — кружка нет.
export function Avatar({ initials, size, className }: { initials: string; size?: 's' | 'm' | 'l'; className?: string }) {
  if (!initials) return null;
  const cls = ['ds-avatar', size && `ds-avatar--${size}`, className].filter(Boolean).join(' ');
  return <span className={cls} aria-hidden="true">{initials}</span>;
}
