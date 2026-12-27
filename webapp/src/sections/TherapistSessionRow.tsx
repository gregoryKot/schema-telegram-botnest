import type { TherapyClientSummary } from '../api';
import { sessionPast } from '../components/therapist/clientTileModel';
import { sessionTime } from './therapistTodayModel';
import { clientDisplayName } from '../../../shared/src/therapy/clientInitials';

// «Сессии сегодня»: фиолетовое поле, плитка на сессию; ближайшая непрошедшая — белой, прошедшая — «прошла».
// `nowTime` — «HH:MM» сейчас в зоне терапевта, как и время сессий.
export function SessionsBlock({ sessions, nowTime, onOpen }: {
  sessions: TherapyClientSummary[]; nowTime: string; onOpen: (code: string) => void;
}) {
  const next = sessions.find((c) => !sessionPast(sessionTime(c), nowTime));
  return (
    <section className="tt-sess-wrap" aria-label="Сессии сегодня">
      <h2 className="tt-h2">Сессии сегодня</h2>
      {sessions.length === 0 ? <p className="tt-empty">Сессий не запланировано</p> : (
        <div className="gr-wrap"><div className="gr-list gr-list--cards"><div className="gr-rows tt-sess">
          {sessions.map((c) => {
            const time = sessionTime(c);
            return (
              <button key={c.urlCode} type="button" className={`ds-list-row gr-row pp-paper gr-row--paper${c === next ? ' is-next' : ''}`}
                onClick={() => onOpen(c.urlCode)}>
                <span><span className="tt-time">{time || '—'}</span>{sessionPast(time, nowTime) && <span className="tt-done">прошла</span>}</span>
                <span className="ds-list-body"><span className="ds-list-title">{clientDisplayName(c)}</span></span>
              </button>
            );
          })}
        </div></div></div>
      )}
    </section>
  );
}
