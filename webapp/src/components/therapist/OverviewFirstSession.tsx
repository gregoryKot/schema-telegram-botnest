import type { TherapyClientSummary } from '../../api';
import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';
import { PAPER_HUE } from '../../../../shared/src/theme/entityLook';
import { hueStyle } from '../../lib/tone';
import { SignArt } from '../art/SignArt';
import { OverviewInvite } from './OverviewInvite';

/** Новый клиент: одна карточка «Первая сессия»; запрос вводят во вкладке «Концептуализация». */
export function OverviewFirstSession({ selectedClient, onRequest }: { selectedClient: TherapyClientSummary; onRequest: () => void }) {
  return (
    <div className="ov-first">
      <div className="pp-paper ov-now" style={hueStyle(PAPER_HUE.sand)}>
        <SignArt sign="talk" size="row" />
        <div>
          <h2 className="ov-now-text">Первая сессия</h2>
          <button type="button" className="ds-btn" onClick={onRequest}>Записать запрос</button>
        </div>
      </div>
      {isVirtualClient(selectedClient) && <OverviewInvite selectedClient={selectedClient} quiet />}
    </div>
  );
}
