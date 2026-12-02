import type { TherapyClientSummary, UserId } from '../api';
import { clientAvatarInitials, clientDisplayName } from '../../../shared/src/therapy/clientInitials';
import { activityStatus, latestIndex, sparkPoints } from './therapistTodayModel';
import { fmtIndex } from '../../../shared/src/needs/dayIndex';
import { glueSpaces } from '../../../shared/src/utils/typo';
import { Avatar } from '../components/Avatar';

interface RowProps { client: TherapyClientSummary; onOpen: (id: UserId) => void }
interface BlockProps { clients: TherapyClientSummary[]; onOpen: (id: UserId) => void }

/** Строка «Активности клиентов»: аватар, имя с давностью, полоски 14 дней и индекс serif; на телефоне — аватар, имя, индекс.
 *  Без светофора: столбики — одни чернила, пропуск — паз. */
function ActivityRow({ client, onOpen }: RowProps) {
  const idx = latestIndex(client);
  return (
    <button type="button" className="ds-list-row ds-list-row--hover tt-row tt-act tt-reset"
      onClick={() => onOpen(client.telegramId)}>
      <Avatar initials={clientAvatarInitials(client)} />
      <span className="tt-who">
        <span className="tt-name">{clientDisplayName(client)}</span>
        <span className="tt-row-sub tt-act-status">{glueSpaces(activityStatus(client).text)}</span>
      </span>
      <span className="ds-spark ds-spark--ink" aria-hidden="true">
        {sparkPoints(client.recentIndexHistory).map((p, i) => (
          <i key={i} className={p.level === 'none' ? 'is-none' : undefined}
            style={{ height: p.height ? `${p.height}%` : undefined }} />
        ))}
      </span>
      <span className={idx == null ? 'tt-idx is-none' : 'tt-idx'}>{fmtIndex(idx)}<span className="tt-idx-cap">индекс дня</span></span>
    </button>
  );
}

/** Строка «Требуют внимания»: аватар, имя и подпись «сколько молчит» цветом предупреждения, стрелка. */
function AttentionRow({ client, onOpen }: RowProps) {
  return (
    <button type="button" className="ds-list-row ds-list-row--hover tt-row tt-attn tt-reset" onClick={() => onOpen(client.telegramId)}>
      <Avatar initials={clientAvatarInitials(client)} />
      <span className="tt-who">
        <span className="tt-name">{clientDisplayName(client)}</span>
        <span className="tt-row-sub">{glueSpaces(activityStatus(client).text)}</span>
      </span>
      <span className="pp-arrow" aria-hidden="true">→</span>
    </button>
  );
}

/** Блок между линиями; пустого «Требуют внимания» нет вовсе — экран его не рисует. */
export function AttentionBlock({ clients, onOpen }: BlockProps) {
  return (
    <section className="pp-block tt-block">
      <h2 className="ds-h3">Требуют внимания</h2>
      <div className="tt-rows">{clients.map(c => <AttentionRow key={c.telegramId} client={c} onOpen={onOpen} />)}</div>
    </section>
  );
}

/** «Активность клиентов» — клиенты с аккаунтом; нет таких — тихая строка с причиной (`empty` — кабинет пуст совсем). */
export function ActivityBlock({ clients, empty, onOpen }: BlockProps & { empty: boolean }) {
  return (
    <section className="pp-block tt-block tt-wide">
      <h2 className="ds-h3">Активность клиентов</h2>
      {clients.length === 0 ? (
        <p className="ds-empty">{empty ? 'Появится, когда клиенты подключатся к приложению' : 'Активность видна у клиентов, подключённых к приложению'}</p>
      ) : (
        <div className="tt-rows">{clients.map(c => <ActivityRow key={c.telegramId} client={c} onOpen={onOpen} />)}</div>
      )}
    </section>
  );
}
