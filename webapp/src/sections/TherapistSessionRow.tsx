import type { CSSProperties } from 'react';
import type { TherapyClientSummary, UserId } from '../api';
import { SESSIONS_LOOK } from '../components/therapist/cabinetLook';
import { SignArt } from '../components/art/SignArt';
import { activityStatus, sessionTime } from './therapistTodayModel';
import { clientDisplayName } from '../../../shared/src/therapy/clientInitials';

interface RowProps { client: TherapyClientSummary; onOpen: (id: UserId) => void; tasksLine?: string | null }

/** Строка «Сессии сегодня» прямо на бумаге неба, между линиями: время serif, имя, подпись
 *  (активность · задания), стрелка. */
export function SessionRow({ client, onOpen, tasksLine }: RowProps) {
  const time = sessionTime(client);
  // у офлайн-клиента активности не бывает — в подписи только задания
  const sub = [activityStatus(client).text, tasksLine].filter(Boolean).join(' · ');
  return (
    <button type="button" className="tt-session tt-reset" onClick={() => onOpen(client.telegramId)}>
      <span className="tt-time">{time || '—'}</span>
      <span className="tt-who">
        <span className="tt-name">{clientDisplayName(client)}</span>
        {sub && <span className="tt-row-sub">{sub}</span>}
      </span>
      <span className="pp-arrow" aria-hidden="true">→</span>
    </button>
  );
}

/** «Сессии сегодня» (#1840, П2): один лист неба терапевта со знаком, строки на бумаге и одна залитая кнопка
 *  к ближайшей встрече (`focus`). Сессий нет — строка между линиями без листа; `plain` — кабинет пуст. */
export function SessionsBlock({ sessions, focus, onOpen, plain, tasksLineOf }: {
  sessions: TherapyClientSummary[]; focus: TherapyClientSummary | null; onOpen: (id: UserId) => void; plain?: boolean;
  tasksLineOf?: (c: TherapyClientSummary) => string | null;
}) {
  const empty = <p className="ds-empty">Сессий не запланировано</p>;
  if (plain || sessions.length === 0) {
    return <section className={plain ? 'tt-sub' : 'pp-block tt-sessions-empty'}><h2 className="ds-label">Сессии сегодня</h2>{empty}</section>;
  }
  return (
    <section className="pp-paper tt-sessions" style={{ '--h': SESSIONS_LOOK.hue } as CSSProperties}>
      <span className="tt-sessions-sign" aria-hidden="true"><SignArt sign={SESSIONS_LOOK.sign} size="row" /></span>
      <h2 className="ds-label tt-sessions-title">Сессии сегодня</h2>
      <div className="tt-session-list">
        {sessions.map(c => <SessionRow key={c.telegramId} client={c} onOpen={onOpen} tasksLine={tasksLineOf?.(c)} />)}
      </div>
      {focus && (
        <button type="button" className="ds-btn ds-btn--lg tt-open" onClick={() => onOpen(focus.telegramId)}>
          Открыть карточку: {clientDisplayName(focus)}
        </button>
      )}
    </section>
  );
}
