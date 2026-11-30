import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import type { TherapyClientSummary, UserId } from '../api';
import { useTr } from '../utils/addressForm';
import '../styles/therapist-today.css';
import { ActivityBlock, AttentionBlock } from './TherapistTodayLists';
import { SessionsBlock } from './TherapistSessionRow';
import { TherapistTodayCounters } from './TherapistTodayCounters';
import { needsAttention, sessionsTodaySorted, todayCounts, trackedClients } from './therapistTodayModel';
import { focusSession } from './therapistTodayView';
import { TherapistTodayHead } from './TherapistTodayHead';
import { TodaySkeletonBody } from '../components/therapist/TodaySkeletonBody';
import { PaperAlert } from '../components/paper/PaperAlert';
import { CabinetEmpty } from '../components/therapist/CabinetEmpty';
import { asArray } from './today/safeData';
import { useClientTaskDigests } from '../components/therapist/useClientTaskDigests';
import { sessionTasksLine } from '../../../shared/src/tasks/taskDigest';

interface Props {
  displayName: string | null;
  onOpenClient: (id: UserId) => void;
  /** «Добавить клиента» у нового терапевта: список клиентов, где форма открыта сразу. */
  onAddClient?: () => void;
}

type Status = 'loading' | 'ready' | 'failed';

// «Сегодня» кабинета. Аудит 2026-11 (U11): сбой загрузки глушился пустым catch,
// и при плохой связи терапевт видел «Нет клиентов» и «Сессий не запланировано» —
// неправду о своей практике. Сбой — PaperAlert с «Повторить», загрузка — силуэт экрана
// (TodaySkeletonBody под шапкой), пустой кабинет — одна сцена SceneCabinet и «Добавить клиента» (b29:
// было три чашки подряд); пустые подсписки — тихой строкой без своих картинок.
export function TherapistTodaySection({ displayName, onOpenClient, onAddClient }: Props) {
  const tr = useTr();
  const [clients, setClients] = useState<TherapyClientSummary[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const { digestOf } = useClientTaskDigests(); // статус заданий у строки сессии — к встрече

  const fetchClients = useCallback(() => api.getTherapyClients()
    .then(c => { setClients(asArray(c)); setStatus('ready'); })
    .catch(() => setStatus('failed')), []);
  useEffect(() => { void fetchClients(); }, [fetchClients]);
  const retry = () => { setStatus('loading'); void fetchClients(); };

  if (status === 'loading') {
    return (
      <div className="ds-page tt-page">
        <TherapistTodayHead displayName={displayName} />
        <TodaySkeletonBody label="Загружаются клиенты" />
      </div>
    );
  }

  if (status === 'failed') {
    return (
      <div className="ds-page tt-page animate-fade">
        <TherapistTodayHead displayName={displayName} />
        <PaperAlert sign="cluster" onRetry={retry}
          title={tr('Клиенты не загрузились. Проверь связь и попробуй ещё раз.', 'Клиенты не загрузились. Проверьте связь и попробуйте ещё раз.')} />
      </div>
    );
  }

  const counts = todayCounts(clients);
  const sessions = sessionsTodaySorted(clients);
  const attention = clients.filter(needsAttention);
  const empty = clients.length === 0;
  return (
    <div className="ds-page tt-page animate-fade">
      <TherapistTodayHead displayName={displayName}>
        {!empty && <TherapistTodayCounters counts={counts} />}
      </TherapistTodayHead>

      {empty && (
        <CabinetEmpty title="Клиентов пока нет"
          text={tr('Добавь первого: карточку для своих записей или приглашение в приложение', 'Добавьте первого: карточку для своих записей или приглашение в приложение')}>
          {onAddClient && <button type="button" className="ds-btn" onClick={onAddClient}>Добавить клиента</button>}
        </CabinetEmpty>
      )}

      <div className={attention.length > 0 ? 'tt-grid tt-grid--attn' : 'tt-grid'}>
        <SessionsBlock sessions={sessions} focus={focusSession(sessions, new Date())} onOpen={onOpenClient} plain={empty}
          tasksLineOf={(c) => { const d = digestOf(c); return d ? sessionTasksLine(d) : null; }} />
        {attention.length > 0 && <AttentionBlock clients={attention} onOpen={onOpenClient} />}
        <ActivityBlock clients={trackedClients(clients)} empty={empty} onOpen={onOpenClient} />
      </div>
    </div>
  );
}
