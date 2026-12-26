import { useContext, useState } from 'react';
import { GuideAddClientSheet } from './marks/GuideAddClientSheet';
import { GuideNameButtons } from './GuideNameButtons';
import { useScreenShare } from '../../appShell/screenShareMode';
import { GuideClientsPickContext, clientsWith, type GuideEntryKind } from './guideClientsPick';

/**
 * Блок «У клиентов» под героем листа режима, схемы или запроса: имена-кнопки, тап — справочник в контексте клиента,
 * «+ Добавить клиенту» — запись в концептуализацию выбранного, «Убрать у клиента» — снять её оттуда. Клиентов нет — нет блока.
 */
export function GuideClientsBlock({ kind, id }: { kind: GuideEntryKind; id: string }) {
  const ctx = useContext(GuideClientsPickContext);
  const [sheet, setSheet] = useState<'add' | 'remove' | null>(null);
  const screenShare = useScreenShare(); // показ экрана: других клиентов не видно
  if (screenShare || !ctx || ctx.roster.length === 0) return null;
  const list = clientsWith(ctx.clients, kind, id);
  const have = new Set(list.map((c) => String(c.id)));
  const free = ctx.roster.filter((c) => !have.has(c.urlCode));
  const holders = ctx.roster.filter((c) => have.has(c.urlCode));
  return (
    <section aria-label="У клиентов" className="gd-clients">
      <h3 className="ds-label gd-label">У клиентов</h3>
      <div className="gd-clients-list">
        <GuideNameButtons key={`${kind}:${id}`} items={list.map((c) => ({ key: String(c.id), name: c.name, onClick: () => ctx.pick(c, kind) }))} />
        {free.length > 0 && <button type="button" className="ds-btn ds-btn--secondary gd-clients-btn" onClick={() => setSheet('add')}>+ Добавить клиенту</button>}
        {holders.length > 0 && <button type="button" className="ds-link gd-clients-remove" onClick={() => setSheet('remove')}>Убрать у клиента</button>}
      </div>
      {sheet && (
        <GuideAddClientSheet
          mode={sheet} clients={sheet === 'add' ? [...free] : holders} onClose={() => setSheet(null)}
          onAdd={(c) => (sheet === 'add' ? ctx.add : ctx.remove)(c.urlCode, kind, id, 'clients_block')}
        />
      )}
    </section>
  );
}
