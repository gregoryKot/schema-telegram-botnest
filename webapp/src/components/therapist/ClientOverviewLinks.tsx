import { useEffect, useState } from 'react';
import { api, type UserId } from '../../api';
import type { ClientDetail } from './clientSheetTypes';
import { mapsLinkRow, planLinkRow } from './overviewLinksModel';
import { usePlanItems } from './plan/usePlanItems';

/** «Дальше по работе» на «Обзоре»: переходы в «План работы» и «Графические карты» с реальными числами. */
export function ClientOverviewLinks({ clientId, setClientTab }: { clientId: UserId; setClientTab: ClientDetail['setClientTab'] }) {
  const plan = usePlanItems(clientId);
  const [maps, setMaps] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    api.listModeMaps(clientId).then(l => { if (alive) setMaps(l.length); }, () => undefined);
    return () => { alive = false; };
  }, [clientId]);
  const rows = [
    { tab: 'plan' as const, row: planLinkRow(plan.items, plan.failed) },
    { tab: 'mode_map' as const, row: mapsLinkRow(maps) },
  ].flatMap(r => (r.row ? [{ tab: r.tab, ...r.row }] : []));
  if (rows.length === 0) return null;
  return (
    <section className="pp-block tk-leaf tk-links" aria-label="Дальше по работе">
      {rows.map(r => (
        <div key={r.tab} className="tk-meet-row tk-link-row">
          <span className="tk-link-text">{r.text}</span>
          <button className="ds-link" style={{ minHeight: 44 }} onClick={() => setClientTab(r.tab)}>{r.link}</button>
        </div>
      ))}
    </section>
  );
}
