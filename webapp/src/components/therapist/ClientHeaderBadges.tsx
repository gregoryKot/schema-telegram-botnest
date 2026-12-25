import type { TherapyClientSummary } from '../../api';
import { isVirtualClient } from './clientSheetHelpers';
import { BrandMark } from '../art/BrandMark';

/** Под именем — только «офлайн» у клиента без аккаунта: тихий текст со знаком продукта без плашки (r1). */
export function ClientHeaderBadges({ client }: { client: TherapyClientSummary }) {
  if (!isVirtualClient(client)) return null;
  return (
    <div className="tk-badges">
      <span className="tk-offline"><BrandMark size={20} simple bare />офлайн</span>
    </div>
  );
}
