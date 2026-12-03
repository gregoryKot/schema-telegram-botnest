import { useTr } from '../../../utils/addressForm';
import type { ConceptShare } from './useClientConceptShare';
import { conceptShareError, conceptShareStatus } from './conceptShareText';

// Тихая строка под заголовком вкладки: видит ли клиент схему случая. Переключатель — пункт меню «⋯» (ConceptMoreMenu).
export function ConceptShareLine({ share }: { share: ConceptShare | null }) {
  const tr = useTr();
  if (!share) return null;
  return (
    <>
      <p className="tcp-share-line">{conceptShareStatus(share.sharedAt)}</p>
      {share.failed && <div role="alert" className="tcp-status is-err">{conceptShareError(tr)}</div>}
    </>
  );
}
