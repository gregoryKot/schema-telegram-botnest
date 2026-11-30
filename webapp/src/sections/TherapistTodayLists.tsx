import type { TherapyClientSummary, UserId } from '../api';
import { clientAvatarInitials, clientDisplayName } from '../../../shared/src/therapy/clientInitials';
import { activityStatus, latestIndex, sparkPoints } from './therapistTodayModel';
import { fmtIndex } from '../../../shared/src/needs/dayIndex';
import { glueSpaces } from '../../../shared/src/utils/typo';
import { Avatar } from '../components/Avatar';

interface RowProps { client: TherapyClientSummary; onOpen: (id: UserId) => void }

/** Строка «Активности клиентов» между линиями: имя до двух строк, подпись давности, полоски за 14 дней
 *  (на телефоне их нет) и индекс serif. Без светофора: столбики — одни чернила, пропуск — паз. */
export function ActivityRow({ client, onOpen }: RowProps) {
  const name = clientDisplayName(client);
  const idx = latestIndex(client);
  return (
    <button type="button" className="tt-row tt-act tt-reset" onClick={() => onOpen(client.telegramId)}>
      <Avatar initials={clientAvatarInitials(client)} />
      <span className="tt-who">
        <span className="tt-name tt-act-name">{name}</span>
        <span className="tt-act-status">{glueSpaces(activityStatus(client).text)}</span>
      </span>
      <span className="ds-spark ds-spark--ink tt-spark" aria-hidden="true">
        {sparkPoints(client.recentIndexHistory).map((p, i) => (
          <i key={i} className={p.level === 'none' ? 'is-none' : undefined}
            style={{ height: p.height ? `${p.height}%` : undefined }} />
        ))}
      </span>
      <span className={idx == null ? 'tt-idx is-none' : 'tt-idx'}>{fmtIndex(idx)}</span>
    </button>
  );
}

/** Строка «Требуют внимания» между линиями: имя переносится на вторую строку, подпись — сколько молчит. */
export function AttentionRow({ client, onOpen }: RowProps) {
  const name = clientDisplayName(client);
  return (
    <button type="button" className="tt-row tt-attn tt-reset" onClick={() => onOpen(client.telegramId)}>
      <Avatar initials={clientAvatarInitials(client)} />
      <span className="tt-who">
        <span className="tt-name">{name}</span>
        <span className="tt-row-sub">{glueSpaces(activityStatus(client).text)}</span>
      </span>
      <span className="pp-arrow" aria-hidden="true">→</span>
    </button>
  );
}
