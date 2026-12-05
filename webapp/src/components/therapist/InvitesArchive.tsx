import { hueStyle } from '../../lib/tone';
import { SignArt } from '../art/SignArt';
import { PaperAlert } from '../paper/PaperAlert';
import { SignGroup } from '../schemaSheets/SignGroup';
import { PendingInvitesList } from '../../../../shared/src/therapy/PendingInvitesList';
import type { PendingInvites } from '../../../../shared/src/therapy/therapyInvites';
import { FormerClientsEntry } from './former/FormerClientsEntry';
import { hasFormerEntry } from './former/formerClientsModel';
import { useFormerClients } from './former/useFormerClients';
import { INVITES_LOOK } from './cabinetLook';

/** Есть ли в группе плитка «Ждут подключения»: приглашения или сбой их загрузки; пока грузятся — нет. */
const hasPendingTile = (p: PendingInvites): boolean => p.invites === null || (p.invites?.length ?? 0) > 0;

// «Приглашения и архив» под клиентами: плитки «Ждут подключения» и «Бывшие клиенты» со знаками Справочника.
// Пустую группу не рисуем вовсе — подпись без плиток выглядела бы потерянной.
export function InvitesArchive({ pending }: { pending: PendingInvites }) {
  const former = useFormerClients();
  if (!hasPendingTile(pending) && !hasFormerEntry(former.list)) return null;
  return (
    <div className="gr-wrap tc-archive">
      <div className="gr-list gr-list--tiles">
        <SignGroup look={{ hue: INVITES_LOOK.hue }} title="Приглашения и архив" label="Приглашения и архив" headAs="h2" plain rowsClassName="gr-rows">
          <PendingInvitesList pending={pending} className="ds-list-row gr-row pp-paper gr-row--paper tc-invites"
            tile={{ style: hueStyle(INVITES_LOOK.hue) }} art={<SignArt sign={INVITES_LOOK.sign} size="row" />}
            failure={(text) => <PaperAlert sign={INVITES_LOOK.sign} title={text} />} />
          <FormerClientsEntry list={former.list} retry={former.retry} />
        </SignGroup>
      </div>
    </div>
  );
}
