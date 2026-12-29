import { useNavigate } from 'react-router-dom';
import { AddHomeScreenButton } from '../../../shared/src/host/AddHomeScreenButton';
import { INSTALL_PAGE_PATH } from '../../../shared/src/host/homeScreen';
import type { SiteLoginNeed } from '../hooks/useSiteLoginStep';

/**
 * «Установить приложение» внутри мессенджера. Обычно открывает /install во внешнем браузере. Кому в Telegram
 * нечем войти в приложение (`needed`) — ту же страницу внутри Telegram: там шаг «добавь вход».
 */
export function InstallAppButton({ need, href, className, onActivated }: {
  need: SiteLoginNeed; href: string; className: string; onActivated?: () => void;
}) {
  const navigate = useNavigate();
  const label = 'Установить приложение';
  if (need === 'none') return <AddHomeScreenButton href={href} className={className} onActivated={onActivated}>{label}</AddHomeScreenButton>;
  return (
    <button type="button" className={className} disabled={need === 'loading'} onClick={() => void navigate(INSTALL_PAGE_PATH)}>{label}</button>
  );
}
