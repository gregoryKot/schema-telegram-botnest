import { useState } from 'react'; import type { UserId } from '../../api';
import { ModeMapSelector } from '../ModeMapSelector';
import { useIsMobile } from '../useIsMobile'; import { useCardObjectId } from '../therapist/clientObjectParam';
import { ModeMapPhoneList } from './ModeMapPhoneList';

// Вкладка «Графические карты» карточки клиента. На телефоне холста-редактора нет: палитра, тулбар и
// подсказки ложились друг на друга (владелец 2026-11-05). Вместо него — список карт с превью, карта
// открывается только для чтения. Условие «телефон» — общее для сайта (useIsMobile). Открытая карта — в адресе (`?map=`).
export function ModeMapTab({ clientId, initialMapId, onOpenConcept }: { clientId: UserId; initialMapId?: number; onOpenConcept: () => void }) {
  const mobile = useIsMobile();
  const [urlId, setUrlId] = useCardObjectId('map');
  const [first] = useState(() => initialMapId ?? urlId ?? undefined);
  if (mobile) return <ModeMapPhoneList clientId={clientId} initialMapId={first} onPick={setUrlId} onOpenConcept={onOpenConcept} />;
  return <ModeMapSelector clientId={clientId} initialMapId={first} onPick={setUrlId} />;
}
