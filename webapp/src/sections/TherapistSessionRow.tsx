import type { TherapyClientSummary, UserId } from '../api';
import { SignArt } from '../components/art/SignArt';
import { SESSIONS_LOOK } from '../components/therapist/cabinetLook';
import { hueStyle } from '../lib/tone';
import { activityStatus, sessionTime } from './therapistTodayModel';
import { clientDisplayName } from '../../../shared/src/therapy/clientInitials';

interface RowProps { client: TherapyClientSummary; onOpen: (id: UserId) => void; tasksLine?: string | null }

// Строка сессии прямо на бумаге листа: время serif, имя, подпись активности и «задания: N выполнено · M ждёт»
// (нет заданий — строки нет); у офлайн-клиента активности не бывает.
function SessionRow({ client, onOpen, tasksLine }: RowProps) {
  const sub = activityStatus(client).text;
  return (
    <button type="button" className="tt-session tt-reset" onClick={() => onOpen(client.telegramId)}>
      <span className="tt-time">{sessionTime(client) || '—'}</span>
      <span className="tt-who">
        <span className="tt-name">{clientDisplayName(client)}</span>
        {sub && <span className="tt-row-sub">{sub}</span>}
        {tasksLine && <span className="tt-row-sub">{tasksLine}</span>}
      </span>
      <span className="pp-arrow" aria-hidden="true">→</span>
    </button>
  );
}

/** «Сессии сегодня»: один лист неба со знаком, строки через линию, одна залитая кнопка — карточка ближайшей ещё не прошедшей (`focus`).
 *  Имя в кнопке без склонения (после двоеточия). `plain` — кабинет пуст: строкой, без листа. */
export function SessionsBlock({ sessions, focus, onOpen, plain, tasksLineOf }: {
  sessions: TherapyClientSummary[]; focus: TherapyClientSummary | null; onOpen: (id: UserId) => void; plain?: boolean;
  tasksLineOf?: (c: TherapyClientSummary) => string | null;
}) {
  if (plain || sessions.length === 0) {
    return (
      <section className="pp-block tt-block tt-block--empty">
        <h2 className="ds-h3">Сессии сегодня</h2>
        <p className="ds-empty">Сессий не запланировано</p>
      </section>
    );
  }
  return (
    <section className="pp-paper tt-sessions" style={hueStyle(SESSIONS_LOOK.hue)}>
      <span className="tt-sessions-sign" aria-hidden="true"><SignArt sign={SESSIONS_LOOK.sign} size="row" /></span>
      <h2 className="ds-label tt-sessions-title">Сессии сегодня</h2>
      <div className="tt-session-list">
        {sessions.map(c => <SessionRow key={c.telegramId} client={c} onOpen={onOpen} tasksLine={tasksLineOf?.(c)} />)}
      </div>
      {focus && <button type="button" className="ds-btn ds-btn--lg tt-open" onClick={() => onOpen(focus.telegramId)}>
        <span className="tt-open-text">Открыть карточку: {clientDisplayName(focus)}</span>
      </button>}
    </section>
  );
}
