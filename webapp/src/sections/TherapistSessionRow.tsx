import type { TherapyClientSummary, UserId } from '../api';
import { hueStyle } from '../lib/tone';
import { clientStateHue } from '../components/therapist/clientStateLook';
import { sessionPast } from '../components/therapist/clientTileModel';
import { sessionTime } from './therapistTodayModel';
import { clientDisplayName } from '../../../shared/src/therapy/clientInitials';

// «Сессии сегодня»: крупная плитка на сессию — время serif и имя; цвет — состояние клиента, прошедшая — «прошла».
// `nowTime` — «HH:MM» сейчас в зоне терапевта, как и время сессий.
export function SessionsBlock({ sessions, nowTime, onOpen }: {
  sessions: TherapyClientSummary[]; nowTime: string; onOpen: (id: UserId) => void;
}) {
  return (
    <section className="tt-sess-wrap" aria-label="Сессии сегодня">
      <h2 className="tt-h2">Сессии сегодня</h2>
      {sessions.length === 0 ? <p className="ds-empty">Сессий не запланировано</p> : (
        <div className="gr-wrap"><div className="gr-list gr-list--cards"><div className="gr-rows tt-sess">
          {sessions.map((c) => {
            const time = sessionTime(c);
            return (
              <button key={c.telegramId} type="button" className="ds-list-row ds-list-row--hover gr-row pp-paper gr-row--paper"
                style={hueStyle(clientStateHue(c))} onClick={() => onOpen(c.telegramId)}>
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
