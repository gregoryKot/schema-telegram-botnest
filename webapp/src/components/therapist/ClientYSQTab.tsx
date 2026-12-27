import '../../styles/therapist-tabs.css';
import '../../styles/therapist-concept.css'; // tcp-status-* — тихая строка статуса, как у концептуализации
import { SCHEMA_DOMAINS } from '../../schemaTherapyData';
import { useTr } from '../../utils/addressForm';
import type { CSSProperties } from 'react';
import { DOMAIN_HUE } from '../../lib/tone';
import { fmtDate, momentDayKey } from '../../utils/format';
import type { ClientData, TherapyClientSummary } from '../../api';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { CONCEPT_EXPORT_EMPTY } from '../../../../shared/src/therapy/conceptExport';
import { buildYsqRows, YSQ_TOP_N } from './ysqRows';
import { ClientEmptyState } from './ClientEmptyState';
import { Layers } from '../art/PaperArt';
import { YSQTable } from './YSQTable';
import { YSQDynamics } from './YSQDynamics';

interface Props {
  clientData: ClientData | null;
  selectedClient: TherapyClientSummary;
  selfSchemaIds: string[];
  ysqSchemaIds: string[];
  ysqRequested: boolean;
  ysqError: string;
  exportCopied: boolean;
  exportEmpty?: boolean; // пустой концепт: экспорт недоступен, подсказка строкой
  handleRequestYsq: () => void;
  handleExport: () => void;
}

export function ClientYSQTab({ clientData, selectedClient, selfSchemaIds, ysqRequested, ysqError, exportCopied, exportEmpty = false, handleRequestYsq, handleExport }: Props) {
  const tr = useTr();
  const virtual = selectedClient.offline === true;

  if (!clientData?.ysqHistory || clientData.ysqHistory.length === 0) {
    if (virtual) return null; // без аккаунта и без результатов вкладки нет (clientTabModel.resolveClientTab)
    return (
      <div className="ds-page tb-page--ysq">
        <ClientEmptyState art={Layers} title="Теста пока нет"
          text="Клиент получит тест на схемы заданием"
          action={ysqRequested ? '✓ Запрос отправлен' : 'Запросить тест'} onAction={handleRequestYsq} disabled={ysqRequested}>
          {ysqError && <div className="tb-error" role="alert">{ysqError}</div>}
        </ClientEmptyState>
        {selfSchemaIds.length > 0 && (
          <div className="tk-empty-extra">
            <div className="ds-label tb-archive-label">Схемы, отмеченные клиентом самостоятельно</div>
            <div className="tb-tags">
              {selfSchemaIds.map(id => {
                const s = SCHEMA_DOMAINS.flatMap(d => d.schemas).find(x => x.id === id);
                const domain = SCHEMA_DOMAINS.find(d => d.schemas.some(x => x.id === id));
                return <span key={id} className="pp-tag" style={(domain ? { '--h': DOMAIN_HUE[domain.id] } : undefined) as CSSProperties | undefined}>{s?.name ?? id}</span>;
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  const hist = clientData.ysqHistory;
  const rows = buildYsqRows(hist[0], hist[1] ?? null);

  return (
    <div className="ds-page tk-tab">
      {/* Заголовок — во вкладке карточки; здесь тихая строка статуса, справа действия. */}
      <div className="tcp-status-line ty-status">
        <span className="tcp-status-info">
          <span>Опросник Янга</span>
          <span className="tcp-status-dot" aria-hidden="true" />
          <span>пройден {clientData.ysqCompletedAt ? fmtDate(momentDayKey(clientData.ysqCompletedAt)) : '–'}</span>
          <span className="tcp-status-dot" aria-hidden="true" />
          <span>{hist.length} {pluralRu(hist.length, 'раз', 'раза', 'раз')}</span>
        </span>
        <div className="tcp-head-actions">
          <button onClick={handleExport} disabled={exportEmpty} className="ds-link tcp-status-act tcp-export">
            {exportCopied ? '✓ Скопировано' : 'Экспорт'}
          </button>
          {!virtual && (
            <button onClick={handleRequestYsq} disabled={ysqRequested} className="ds-link tcp-status-act">
              {ysqRequested ? '✓ Запрос отправлен' : 'Запросить повтор'}
            </button>
          )}
        </div>
      </div>
      {exportEmpty && <div className="tb-meta">{CONCEPT_EXPORT_EMPTY}</div>}
      {ysqError && <div className="tb-error">{ysqError}</div>}

      <YSQTable rows={rows} hasPrev={hist.length > 1} />
      {hist.length >= 2 && <YSQDynamics chronHist={hist.slice().reverse()} top={rows.slice(0, YSQ_TOP_N)} />}
    </div>
  );
}
