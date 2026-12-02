import type { ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { useTheme } from '../../components/landing-kit-hooks';
import { useIsMobile } from '../../components/useIsMobile';
import { PlaqueHeader, PlaqueFooter } from './PlaqueChrome';
import '../../styles/plaque-fonts.css';
import '../../styles/plaque.css';
import '../../styles/plaque-form.css';
import '../../styles/plaque-pages.css';

interface FrameProps {
  children: ReactNode;
  /** Главная раскрывает запись на месте; у остальных — ссылка на главную. Страница ссылок — без футера (целиком на экране телефона). */
  booking?: { onBook: () => void; open: boolean }; footer?: boolean;
}

// Оболочка страницы визитки «Табличка на двери»: токены .plaque, шапка, футер, тема по системе.
export function PlaqueFrame({ children, booking, footer = true }: FrameProps) {
  const { theme, toggle } = useTheme(true);
  const phone = useIsMobile();
  return (
    <div className="plaque" style={{ flex: '1 1 0%', minWidth: 0, alignSelf: 'flex-start' }}>
      <PlaqueHeader phone={phone} theme={theme} onToggleTheme={toggle} booking={booking} />
      {children}
      {footer && <PlaqueFooter phone={phone} theme={theme} onToggleTheme={toggle} />}
    </div>
  );
}

/** Layout-маршрут внутренних страниц визитки (отзывы, запись, юридические). Статьи — под PracticeBrand. */
export function PlaqueShell() {
  return <PlaqueFrame><div className="pq-page"><Outlet /></div></PlaqueFrame>;
}
