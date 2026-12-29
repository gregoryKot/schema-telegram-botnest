import type { TherapyClientSummary } from '../../api';
// Местный день — для nextSession; активность клиента — по его календарю.
import { todayStr } from '../../utils/format';
import { ClientsSkeleton } from './ClientTilesSkeleton';
import { rememberShape } from './shapeMemory';
import { useWaitLimit } from '../../hooks/useWaitLimit';
import { AddClientForm } from './AddClientForm';
import { CardClaimBanner } from '../../../../shared/src/therapy/CardClaimBanner';
import { ClientCard } from './ClientCard';
import { todayCounts } from '../../sections/therapistTodayModel';
import { SearchEmpty } from '../art/PaperEmpty';
import { PaperAlert } from '../paper/PaperAlert';
import { CabinetEmpty, ClientsFailed } from './CabinetEmpty';
import { SignArt } from '../art/SignArt';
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
  // Пустой список — онбординг (форма сразу); созданного клиента не прячем, пока не увидена ссылка (created).
  const noClients = !loadFailed && clients.length === 0;
  const formVisible = addClient.open || noClients || addClient.created !== null;

  const today = todayStr();
  const filtered = sortRoster(filterRoster(clients, searchQuery, filterStatus), today);
  const { sessions } = todayCounts(clients);
  // Плашка сверки стоит над списком: ждём её вместе с ним, чтобы список не уехал вниз.
  const waitClaims = useWaitLimit(addClient.claims.claims === undefined);
  if (loading || (waitClaims && !loadFailed)) return <div className="therapist-scroll therapist-scroll--list"><ClientsSkeleton /></div>;
  const whole = !searchQuery && filterStatus === 'all' && !addClient.open;

  return (
    <div className="therapist-scroll therapist-scroll--list" key={`list-${animKey}`}>
      <div className="ds-page gr-page tc-page" ref={whole ? rememberShape : undefined}>
        <ClientListHero counts={{ total: clients.length, sessions }} formVisible={formVisible} onToggle={() => addClient.setOpen(v => !v)} />
        <CardClaimBanner claims={addClient.claims} rowClassName="nt-tile tc-claim" art={signOf(CLAIM_SIGN)} failure={blockAlert(CLAIM_SIGN)} />
        {noClients && !addClient.created && <CabinetEmpty />}
        {formVisible && <AddClientForm addClient={addClient} cancelable={!noClients} />}
        <div className="gr-column">
          {!noClients && !loadFailed && ( // сбой — не ноль: «Все 0» было бы неправдой
            <>
              <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                     placeholder="Найти клиента" aria-label="Найти клиента" className="ds-input ds-input--search" />
              <StatusFilter value={filterStatus} onChange={setFilterStatus} counts={rosterCounts(clients)} />
              <ClientStateLegend />
            </>
          )}
          {loadFailed ? (
            // Сбой ≠ пусто: полный ростер не должен выглядеть как «клиентов нет».
            <ClientsFailed onRetry={onRetry} />
          ) : clients.length === 0 ? null : filtered.length === 0 ? ( // пустой раздел — CabinetEmpty выше, над формой
            searchQuery.trim()
              ? <SearchEmpty />
              : <SearchEmpty title="Таких клиентов сейчас нет">Все карточки — во вкладке «Все»</SearchEmpty>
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
