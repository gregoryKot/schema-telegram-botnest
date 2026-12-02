import type { TherapyClientSummary } from '../../api';
import { hueStyle } from '../../lib/tone';
import { ROSTER_HUE } from './cabinetLook';
import { rosterActivityLine, rosterMeeting, rosterSchemas, rosterSilence, rosterTone } from './rosterModel';
import { sparkPoints } from '../../sections/therapistTodayModel';
import { clientDisplayName } from '../../../../shared/src/therapy/clientInitials';

interface Props {
  client: TherapyClientSummary;
  today: string;
  onOpen: (client: TherapyClientSummary) => void;
  /** «выполнено с прошлой встречи: N» — тихим текстом рядом с активностью; нет выполненных — нет отметки. */
  tasksMark?: string | null;
}

/** Полоски индекса за 14 дней (как «Активность клиентов» на «Сегодня»); ни одной отметки — «нет отметок». */
function Activity({ history }: { history: (number | null)[] }) {
  if (!history.some((v) => v != null)) return <span className="tc-paper-sub">нет отметок</span>;
  return (
    <span className="ds-spark ds-spark--ink tc-spark" aria-hidden="true">
      {sparkPoints(history).map((p, i) => (
        <i key={i} className={p.level === 'none' ? 'is-none' : undefined} style={{ height: p.height ? `${p.height}%` : undefined }} />
      ))}
    </span>
  );
}

// Лист клиента «Всех клиентов» (#1840, П1): оттенок бумаги — состояние (ROSTER_HUE), без знака; встреча — pp-meta,
// имя serif, схемы через «·», внизу активность и полоски; лист целиком — кнопка в карточку.
export function ClientCard({ client, today, onOpen, tasksMark }: Props) {
  const tone = rosterTone(client);
  const meeting = rosterMeeting(client, today);
  const schemas = rosterSchemas(client.schemaIds);
  return (
    <button type="button" className="pp-paper tc-paper" data-tone={tone} style={hueStyle(ROSTER_HUE[tone])} onClick={() => onOpen(client)}>
      <span className={meeting.today ? 'pp-meta tc-when' : 'pp-meta tc-when is-later'}>{meeting.text}</span>
      <span className="tc-name">{clientDisplayName(client)}</span>
      {schemas && <span className="tc-schemas">{schemas}</span>}
      <span className="tc-paper-foot">
        {tone === 'offline' ? (
          <><span className="tc-paper-sub">Офлайн · <span className="tc-invite-cta">Пригласить в приложение</span></span><span className="pp-arrow" aria-hidden="true">→</span></>
        ) : (
          <>
            <span className={tone === 'attention' ? 'tc-paper-sub tc-silence' : 'tc-paper-sub'}>
              {tone === 'attention' ? rosterSilence(client) : rosterActivityLine(client)}
              {tasksMark && <span className="tc-tasks">{tasksMark}</span>}
            </span>
            <Activity history={client.recentIndexHistory} />
          </>
        )}
      </span>
    </button>
  );
}
