// «Полная концептуализация»: отдельный экран поверх вкладки. Своя запись на сервере;
// концептуализацию, карточки и тесты клиента только читает.
import type { ClientDetail } from '../clientSheetTypes';
import { conceptClientName } from '../concept/conceptClientName';
import { useIsMobile } from '../../useIsMobile';
import { FcBody } from './FcBody';
import { FcScreenShell } from './FcScreenShell';
import { useFullConcept } from './useFullConcept';

interface Props { detail: ClientDetail; client: NonNullable<ClientDetail['selectedClient']>; onClose: () => void }

export function FullConceptScreen({ detail, client, onClose }: Props) {
  const full = useFullConcept(client.urlCode);
  const name = conceptClientName(client);
  const short = useIsMobile(); // на телефоне полное название не помещается рядом с именем
  return (
    <FcScreenShell title={name ? `${name} · ${short ? 'разбор' : 'полная концептуализация'}` : 'Полная концептуализация'}
      client={client} full={full} saveState={full.saveState} onRetry={full.retrySave} onClose={onClose}>
      {(onGuide) => <FcBody detail={detail} doc={full.doc} onChange={full.change} onGuide={onGuide} />}
    </FcScreenShell>
  );
}
