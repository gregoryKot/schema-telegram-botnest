import { useContext, useState } from 'react';
import { GuideAddClientSheet } from './marks/GuideAddClientSheet';
import { useScreenShare } from '../../appShell/screenShareMode';
import { GuideClientsPickContext, clientsWith, type GuideEntryKind } from './guideClientsPick';

/**
 * Блок «У клиентов» под героем листа режима, схемы или запроса: имена-кнопки, тап — справочник в контексте клиента,
 * «+ Добавить клиенту» — выбор клиента и запись в его концептуализацию. Клиентов у терапевта нет — нет блока.
 */
export function GuideClientsBlock({ kind, id }: { kind: GuideEntryKind; id: string }) {
  const ctx = useContext(GuideClientsPickContext);
  const [adding, setAdding] = useState(false);
  const screenShare = useScreenShare(); // показ экрана: других клиентов не видно
  if (screenShare || !ctx || ctx.roster.length === 0) return null;
  const list = clientsWith(ctx.clients, kind, id);
  const have = new Set(list.map((c) => String(c.id)));
  const free = ctx.roster.filter((c) => !have.has(String(c.telegramId)));
  return (
    <section aria-label="У клиентов" className="gd-clients">
      <h3 className="ds-label gd-label">У клиентов</h3>
      <div className="gd-clients-list">
        {list.map((c) => (
          <button key={c.id} type="button" className="ds-btn ds-btn--secondary gd-clients-btn" onClick={() => ctx.pick(c, kind)}>{c.name}</button>
        ))}
        {free.length > 0 && <button type="button" className="ds-btn ds-btn--secondary gd-clients-btn" onClick={() => setAdding(true)}>+ Добавить клиенту</button>}
      </div>
      {adding && (
        <GuideAddClientSheet
          clients={[...free]} onClose={() => setAdding(false)}
          onAdd={(c) => ctx.add(c.telegramId, kind, id, 'clients_block')}
        />
      )}
    </section>
  );
}
