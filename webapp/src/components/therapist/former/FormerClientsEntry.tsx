import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { api } from '../../../api';
import { hueStyle } from '../../../lib/tone';
import { SignArt } from '../../art/SignArt';
import type { FormerList } from './useFormerClients';
import { formerSummary, hasFormerEntry } from './formerClientsModel';
import { FORMER_LOOK } from '../cabinetLook';
import { CABINET_FORMER_CLIENTS_OPEN_EVENT } from '../../../../../shared/src/share/analytics';
const FormerClientsSheet = lazy(() =>
  import('./FormerClientsSheet').then((m) => ({ default: m.FormerClientsSheet })),
);

// Плитка «Бывшие клиенты» в группе «Приглашения и архив»: знак Horizon на сливе, число и кто ушёл; тап — лист бывших.
export function FormerClientsEntry({ list, retry }: { list: FormerList; retry: () => void }) {
  const [open, setOpen] = useState(false);
  const sent = useRef(false);
  useEffect(() => {
    if (!open || sent.current) return;
    sent.current = true;
    api.trackEvent(CABINET_FORMER_CLIENTS_OPEN_EVENT);
  }, [open]);
  if (!hasFormerEntry(list)) return null;
  const ready = list.state === 'ready';
  return (
    <>
      <button type="button" className="ds-list-row ds-list-row--hover gr-row pp-paper gr-row--paper" style={hueStyle(FORMER_LOOK.hue)}
        onClick={() => setOpen(true)}>
        <span className="gr-mark"><SignArt sign={FORMER_LOOK.sign} size="row" /></span>
        <span className="ds-list-body">
          <span className="ds-list-title">Бывшие клиенты{ready && `\u00a0· ${list.clients.length}`}</span>
          <span className="tc-line">{ready ? formerSummary(list.clients) : 'Список не загрузился'}</span>
        </span>
      </button>
      {open && (
        <Suspense fallback={null}>
          <FormerClientsSheet list={list} onRetry={retry} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
