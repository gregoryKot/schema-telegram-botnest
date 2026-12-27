import { useCallback } from 'react';
import { useAsyncData } from '../hooks/useAsyncData';
import { api, type TherapyClientSummary } from '../api';
import { useTr } from '../utils/addressForm';
import '../styles/therapist-clients.css';
import '../styles/therapist-today.css';
import { ClientGroup } from './TherapistTodayLists';
import { SessionsBlock } from './TherapistSessionRow';
import { needsAttention, sessionsTodaySorted } from './therapistTodayModel';
import { TherapistTodayHead } from './TherapistTodayHead';
import { todayRest } from '../components/therapist/clientTileModel';
import { momentTime, todayStr } from '../utils/format';
import { pluralRu } from '../../../shared/src/utils/pluralRu';
import '../styles/guide-reference.css';
import { TodaySkeletonBody } from '../components/therapist/TodaySkeletonBody';
import { PaperAlert } from '../components/paper/PaperAlert';
import { CabinetEmpty } from '../components/therapist/CabinetEmpty';
import { asArray } from './today/safeData';

interface Props {
  displayName: string | null;
  onOpenClient: (code: string) => void;
  /** «Добавить клиента» у нового терапевта: список клиентов, где форма открыта сразу. */
  onAddClient?: () => void;
}

// «Сегодня» кабинета. Аудит 2026-11 (U11): сбой загрузки глушился пустым catch,
// и при плохой связи терапевт видел «Нет клиентов» и «Сессий не запланировано» —
// неправду о своей практике. Сбой — PaperAlert с «Повторить», загрузка — силуэт экрана
// (TodaySkeletonBody под шапкой), пустой кабинет — одна сцена SceneCabinet и «Добавить клиента» (b29:
// было три чашки подряд); пустые подсписки — тихой строкой без своих картинок.
export function TherapistTodaySection({ displayName, onOpenClient, onAddClient }: Props) {
  const tr = useTr();
  const fetchClients = useCallback(async () => asArray(await api.getTherapyClients()), []);
  const { data: clients, failed, retry } = useAsyncData<TherapyClientSummary[] | null>(fetchClients, null);

  if (clients === null && !failed) {
    return (
      <div className="ds-page tt-page">
        <TherapistTodayHead displayName={displayName} />
        <TodaySkeletonBody label="Загружаются клиенты" />
      </div>
    );
  }

  if (clients === null) {
    return (
      <div className="ds-page tt-page">
        <TherapistTodayHead displayName={displayName} />
        <PaperAlert sign="cluster" onRetry={() => void retry()}
          title={tr('Клиенты не загрузились. Проверь связь и попробуй ещё раз.', 'Клиенты не загрузились. Проверьте связь и попробуйте ещё раз.')} />
      </div>
    );
  }

  const sessions = sessionsTodaySorted(clients);
  const attention = clients.filter(needsAttention);
  const empty = clients.length === 0;
  const today = todayStr();
  return (
    <div className="ds-page gr-page tt-page">
      <TherapistTodayHead displayName={displayName}>
        {!empty && <p className="pp-hero-text">{sessions.length > 0
          ? `${sessions.length} ${pluralRu(sessions.length, 'сессия', 'сессии', 'сессий')} сегодня` : 'Сегодня сессий нет'}</p>}
      </TherapistTodayHead>

      {empty ? (
        <CabinetEmpty title="Клиентов пока нет"
          text={tr('Добавь первого: карточку для своих записей или приглашение в приложение', 'Добавьте первого: карточку для своих записей или приглашение в приложение')}>
          {onAddClient && <button type="button" className="ds-btn" onClick={onAddClient}>Добавить клиента</button>}
        </CabinetEmpty>
      ) : (
        <div className="gr-column">
          <SessionsBlock sessions={sessions} nowTime={momentTime(new Date().toISOString())} onOpen={onOpenClient} />
          <div className="gr-wrap"><div className="gr-list gr-list--tiles">
            <ClientGroup title="Требуют внимания" clients={attention} today={today} onOpen={onOpenClient} />
            <ClientGroup title="Остальные клиенты" clients={todayRest(clients)} today={today} onOpen={onOpenClient} />
          </div></div>
        </div>
      )}
    </div>
  );
}
