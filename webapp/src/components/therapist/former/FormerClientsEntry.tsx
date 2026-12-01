import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { api } from '../../../api';
import { useFormerClients } from './useFormerClients';
import { CABINET_FORMER_CLIENTS_OPEN_EVENT } from '../../../../../shared/src/share/analytics';
const FormerClientsSheet = lazy(() =>
  import('./FormerClientsSheet').then((m) => ({ default: m.FormerClientsSheet })),
);
import '../../../styles/former-clients.css';

// Вход в список клиентов: строка «Бывшие клиенты» — только если они есть; пока грузится — нет строки (без мигания), сбой — строка с повтором внутри.
export function FormerClientsEntry() {
  const { list, retry } = useFormerClients();
  const [open, setOpen] = useState(false);
  const sent = useRef(false);
  useEffect(() => {
    if (!open || sent.current) return;
    sent.current = true;
    api.trackEvent(CABINET_FORMER_CLIENTS_OPEN_EVENT);
  }, [open]);
  if (list.state === 'loading' || (list.state === 'ready' && list.clients.length === 0)) return null;
  return (
    <>
      <button type="button" className="fc-entry" onClick={() => setOpen(true)}>
        Бывшие клиенты{list.state === 'ready' && <span className="fc-entry-n">{list.clients.length}</span>}
      </button>
      {open && (
        <Suspense fallback={null}>
          <FormerClientsSheet list={list} onRetry={retry} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
