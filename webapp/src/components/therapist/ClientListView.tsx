import { useTr } from '../../utils/addressForm';
import type { TherapyClientSummary } from '../../api';
// Местный день — для nextSession; активность клиента — по его календарю.
import { todayStr } from '../../utils/format';
import { SkeletonLines } from '../Skeleton';
import { AddClientForm } from './AddClientForm';
import { CardClaimBanner } from '../../../../shared/src/therapy/CardClaimBanner';
import { ClientCard } from './ClientCard';
import { todayCounts } from '../../sections/therapistTodayModel';
import { PaperEmpty } from '../art/PaperEmpty'; import { PaperAlert } from '../paper/PaperAlert';
import { SignArt } from '../art/SignArt';
import { Sheets } from '../art/PaperArt';
import { ClientListHero } from './ClientListHero';
import { ClientStateLegend } from './ClientStateLegend';
import { InvitesArchive } from './InvitesArchive';
import { CLAIM_SIGN } from './cabinetLook';
import { filterRoster, rosterCounts, sortRoster, type RosterStatus } from './rosterModel';
import { StatusFilter } from './StatusFilter';
import type { useAddClient } from './useAddClient';
import type { ClientTab } from './clientSheetTypes';
import '../../styles/guide-reference.css';
import '../../styles/therapist-clients.css';

interface Props {
  animKey: number;
  clients: TherapyClientSummary[];
  loading: boolean;
  loadFailed: boolean;
  onRetry: () => void;
  searchQuery: string;
  setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
  filterStatus: RosterStatus;
  setFilterStatus: React.Dispatch<React.SetStateAction<RosterStatus>>;
  openClient: (client: TherapyClientSummary, tab?: ClientTab) => void;
  addClient: ReturnType<typeof useAddClient>;
}

const signOf = (sign: typeof CLAIM_SIGN) => <span className="tc-block-sign" aria-hidden="true"><SignArt sign={sign} size="row" /></span>;
const blockAlert = (sign: typeof CLAIM_SIGN) => (text: string) => <PaperAlert sign={sign} title={text} />;

export function ClientListView({
  animKey, clients, loading, loadFailed, onRetry, searchQuery, setSearchQuery,
  filterStatus, setFilterStatus, openClient, addClient,
}: Props) {
  const tr = useTr();
  // Пустой список — онбординг (форма сразу); созданного клиента не прячем, пока не увидена ссылка (created).
  const noClients = !loading && !loadFailed && clients.length === 0;
  const formVisible = addClient.open || noClients || addClient.created !== null;

  const today = todayStr();
  const filtered = sortRoster(filterRoster(clients, searchQuery, filterStatus), today);
  const { sessions } = todayCounts(clients);

  return (
    <div className="therapist-scroll therapist-scroll--list" key={`list-${animKey}`}>
      <div className="ds-page gr-page tc-page">
        <ClientListHero counts={{ total: clients.length, sessions }} formVisible={formVisible} onToggle={() => addClient.setOpen(v => !v)} />
        <CardClaimBanner claims={addClient.claims} rowClassName="pp-block tc-claim" art={signOf(CLAIM_SIGN)} failure={blockAlert(CLAIM_SIGN)} />
        {formVisible && <AddClientForm addClient={addClient} cancelable={!noClients} />}
        <div className="gr-column">
          {/* Сбой — не ноль: без ростера искать не в чем, а «Все 0» было бы неправдой. */}
          {!noClients && !loadFailed && (
            <>
              <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                     placeholder="Найти клиента" aria-label="Найти клиента" className="ds-input ds-input--search" />
              <StatusFilter value={filterStatus} onChange={setFilterStatus} counts={loading ? null : rosterCounts(clients)} />
              <ClientStateLegend />
            </>
          )}
          {loading ? (
            <div className="tc-papers" aria-hidden>
              {[0, 1, 2, 3].map(i => <div key={i} className="tc-paper-skel"><SkeletonLines widths={['35%', '55%']} /></div>)}
            </div>
          ) : loadFailed ? (
            // Сбой ≠ пусто: полный ростер не должен выглядеть как «клиентов нет».
            <PaperAlert sign="cluster" className="tc-error" onRetry={onRetry}
              title={tr('Не удалось загрузить клиентов. Проверь соединение и обнови страницу', 'Не удалось загрузить клиентов. Проверьте соединение и обновите страницу')} />
          ) : clients.length === 0 ? (
            // Пустой список — пустое состояние на бумаге (К18); главное действие — открытая форма выше.
            <PaperEmpty art={Sheets} title="Клиентов пока нет">{tr('Введи имя клиента выше — появится первая карточка', 'Введите имя клиента выше — появится первая карточка')}</PaperEmpty>
          ) : filtered.length === 0 ? (
            <PaperEmpty>Ничего не найдено</PaperEmpty>
          ) : (
            <div className="gr-wrap"><div className="gr-list gr-list--cards"><div className="gr-rows">
              {filtered.map(client => <ClientCard key={client.urlCode} client={client} today={today} onOpen={openClient} />)}
            </div></div></div>
          )}
          <InvitesArchive pending={addClient.pending} />
        </div>
      </div>
    </div>
  );
}
