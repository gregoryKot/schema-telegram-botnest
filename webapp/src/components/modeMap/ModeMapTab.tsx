import type { UserId } from '../../api';
import { ModeMapSelector } from '../ModeMapSelector';
import { useIsMobile } from '../useIsMobile';
import { ModeMapPhoneList } from './ModeMapPhoneList';

// Вкладка «Графические карты» карточки клиента. На телефоне холста-редактора нет: палитра, тулбар и
// подсказки ложились друг на друга (владелец 2026-11-05). Вместо него — список карт с превью, карта
// открывается только для чтения. Условие «телефон» — общее для сайта (useIsMobile).
export function ModeMapTab({ clientId, initialMapId }: { clientId: UserId; initialMapId?: number }) {
  const mobile = useIsMobile();
  if (mobile) return <ModeMapPhoneList clientId={clientId} initialMapId={initialMapId} />;
  return <ModeMapSelector clientId={clientId} initialMapId={initialMapId} />;
}
