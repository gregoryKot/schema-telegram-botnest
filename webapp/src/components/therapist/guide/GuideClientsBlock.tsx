import { useContext } from 'react';
import { GuideClientsPickContext, clientsWith } from './guideClientsPick';

/** Блок «У клиентов» под героем листа режима или схемы: имена-кнопки, тап — справочник в контексте клиента. Нет клиентов — нет блока. */
export function GuideClientsBlock({ kind, id }: { kind: 'mode' | 'schema'; id: string }) {
  const ctx = useContext(GuideClientsPickContext);
  const list = ctx ? clientsWith(ctx.clients, kind, id) : [];
  if (!ctx || list.length === 0) return null;
  return (
    <section aria-label="У клиентов" className="gd-clients">
      <h3 className="ds-label gd-label">У клиентов</h3>
      <div className="gd-clients-list">
        {list.map((c) => (
          <button key={c.id} type="button" className="ds-btn ds-btn--secondary gd-clients-btn" onClick={() => ctx.pick(c, kind)}>{c.name}</button>
        ))}
      </div>
    </section>
  );
}
