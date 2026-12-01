import { Outlet } from 'react-router-dom';

/**
 * Layout-маршрут статей визитки (kotlarewski): класс `.landing-personal-brand` (index.css) даёт им
 * индиго и свой шрифт. Остальные страницы визитки — в оболочке «Таблички» (pages/landing/PlaqueShell).
 * `display: contents` — обёртка не создаёт бокс и не ломает flex-раскладку `#root`.
 */
export function PracticeBrand() {
  return (
    <div className="landing-personal-brand" style={{ display: 'contents' }}>
      <Outlet />
    </div>
  );
}
