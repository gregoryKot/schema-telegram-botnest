import type { TherapyClientSummary } from '../../api';
import { clientHeaderMeta } from './clientHeaderMeta';
import { isVirtualClient } from './clientSheetHelpers';
import { BrandMark } from '../art/BrandMark';

/** Строка-подпись под именем: «офлайн» — тихий текст со знаком продукта без плашки (r1), мета (дни встреч, срок…) — строкой. Встреча — eyebrow над именем. */
export function ClientHeaderBadges({ client }: { client: TherapyClientSummary }) {
  const meta = clientHeaderMeta(client);
  return (
    <div className="tk-badges">
      {isVirtualClient(client) && <span className="tk-offline"><BrandMark size={20} simple bare />офлайн</span>}
      {meta && <span className="tk-meta">{meta}</span>}
    </div>
  );
}
