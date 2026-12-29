// «Полная концептуализация»: отдельный экран поверх вкладки. Своя запись на сервере;
// концептуализацию, карточки и тесты клиента только читает.
import { ConceptFullscreenSheet } from '../ConceptFullscreenSheet';
import type { ClientDetail } from '../clientSheetTypes';
import { conceptClientName } from '../concept/conceptClientName';
import { Skeleton } from '../../Skeleton';
import { useIsMobile } from '../../useIsMobile';
import { useConceptGuide } from '../guide/useConceptGuide';
import { guideMarkClient } from '../guide/marks/useClientGuideMarks';
import { GuideClientContext } from '../guide/guideClientContext';
import { FcBody } from './FcBody';
import { useFullConcept, type FcSaveState } from './useFullConcept';

const SAVE_TEXT: Record<FcSaveState, string> = {
  idle: '', pending: 'Сохраняю…', saving: 'Сохраняю…', saved: 'Сохранено', error: 'Не сохранилось',
};

const COLUMN = 928; // оглавление 240, зазор 48 и вопрос 640 (.fc)

interface Props { detail: ClientDetail; client: NonNullable<ClientDetail['selectedClient']>; onClose: () => void }

export function FullConceptScreen({ detail, client, onClose }: Props) {
  const clientId = client.urlCode;
  const full = useFullConcept(clientId);
  const name = conceptClientName(client);
  const short = useIsMobile(); // на телефоне полное название не помещается рядом с именем
  const guide = useConceptGuide({ plan: { clientId }, client: guideMarkClient(client) });
  const status = (
    <span className="fc-save" role="status">
      <span className={full.saveState === 'saved' ? 'fc-save-done' : undefined}>{SAVE_TEXT[full.saveState]}</span>
      {full.saveState === 'error' && <button type="button" className="ds-link" onClick={full.retrySave}>Повторить</button>}
    </span>
  );
  return (
    <>
    <ConceptFullscreenSheet title={name ? `${name} · ${short ? 'разбор' : 'полная концептуализация'}` : 'Полная концептуализация'} closeLabel="Назад" onClose={onClose} toolbar={status} column={COLUMN} page>
      {full.load === 'loading' && <div className="fc-plain" aria-busy="true"><Skeleton height={32} /><Skeleton height={56} /><Skeleton height={120} /></div>}
      {full.load === 'failed' && (
        <div className="fc-plain" role="alert">
          <p>Не загрузилось. Записанное на месте.</p>
          <button type="button" className="ds-btn ds-btn--secondary" onClick={full.reload}>Повторить</button>
        </div>
      )}
      {full.load === 'unreadable' && <p className="fc-plain" role="alert">Записанное не прочиталось. Изменения закрыты, чтобы его не затереть.</p>}
      {full.load === 'ready' && <FcBody detail={detail} doc={full.doc} onChange={full.change} onGuide={guide.open} />}
    </ConceptFullscreenSheet>
    {/* Без клиента в контексте: из разбора концептуализация не пишется. */}
    <GuideClientContext.Provider value={null}>{guide.sheets}</GuideClientContext.Provider>
    </>
  );
}
