// Окно документа FullConcept: шапка с состоянием записи, загрузка, отказ и нечитаемое. Содержимое — только готовому документу.
import type { ReactNode } from 'react';
import { ConceptFullscreenSheet } from '../ConceptFullscreenSheet';
import type { ClientDetail } from '../clientSheetTypes';
import { Skeleton } from '../../Skeleton';
import { useConceptGuide } from '../guide/useConceptGuide';
import { guideMarkClient } from '../guide/marks/useClientGuideMarks';
import { GuideClientContext } from '../guide/guideClientContext';
import type { FcAbout } from './fcTypes';
import type { FcSaveState, useFullConcept } from './useFullConcept';

const SAVE_TEXT: Record<FcSaveState, string> = {
  idle: '', pending: 'Сохраняю…', saving: 'Сохраняю…', saved: 'Сохранено', error: 'Не сохранилось',
};

const COLUMN = 928; // оглавление 240, зазор 48 и вопрос 640 (.fc)

interface Props {
  title: string;
  client: NonNullable<ClientDetail['selectedClient']>;
  full: Pick<ReturnType<typeof useFullConcept>, 'load' | 'reload'>;
  saveState: FcSaveState;
  onRetry: () => void;
  onClose: () => void;
  children: (onGuide: (about: FcAbout) => void) => ReactNode;
}

export function FcScreenShell({ title, client, full, saveState, onRetry, onClose, children }: Props) {
  const guide = useConceptGuide({ plan: { clientId: client.urlCode }, client: guideMarkClient(client) });
  const status = (
    <span className="fc-save" role="status">
      <span className={saveState === 'saved' ? 'fc-save-done' : undefined}>{SAVE_TEXT[saveState]}</span>
      {saveState === 'error' && <button type="button" className="ds-link" onClick={onRetry}>Повторить</button>}
    </span>
  );
  return (
    <>
    <ConceptFullscreenSheet title={title} closeLabel="Назад" onClose={onClose} toolbar={status} column={COLUMN} page>
      {full.load === 'loading' && <div className="fc-plain" aria-busy="true"><Skeleton height={32} /><Skeleton height={56} /><Skeleton height={120} /></div>}
      {full.load === 'failed' && (
        <div className="fc-plain" role="alert">
          <p>Не загрузилось. Записанное на месте.</p>
          <button type="button" className="ds-btn ds-btn--secondary" onClick={full.reload}>Повторить</button>
        </div>
      )}
      {full.load === 'unreadable' && <p className="fc-plain" role="alert">Записанное не прочиталось. Изменения закрыты, чтобы его не затереть.</p>}
      {full.load === 'ready' && children(guide.open)}
    </ConceptFullscreenSheet>
    {/* Без клиента в контексте: из разбора концептуализация не пишется. */}
    <GuideClientContext.Provider value={null}>{guide.sheets}</GuideClientContext.Provider>
    </>
  );
}
