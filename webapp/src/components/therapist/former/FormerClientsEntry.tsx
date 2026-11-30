import { useEffect, useRef, useState } from 'react';
import { api } from '../../../api';
import { useFormerClients } from './useFormerClients';
import { FormerClientsSheet } from './FormerClientsSheet';
import '../../../styles/former-clients.css';

// Вход в список клиентов: строка «Бывшие клиенты» — только если они есть; пока грузится — нет строки (без мигания), сбой — строка с повтором внутри.
export function FormerClientsEntry() {
  const { list, retry } = useFormerClients();
  const [open, setOpen] = useState(false);
  const sent = useRef(false);
  useEffect(() => {
    if (!open || sent.current) return;
    sent.current = true;
    api.trackEvent('cabinet_former_clients_open');
  }, [open]);
  if (list.state === 'loading' || (list.state === 'ready' && list.clients.length === 0)) return null;
  return (
    <>
      <button type="button" className="fc-entry" onClick={() => setOpen(true)}>
        Бывшие клиенты{list.state === 'ready' && <span className="fc-entry-n">{list.clients.length}</span>}
      </button>
      {open && <FormerClientsSheet list={list} onRetry={retry} onClose={() => setOpen(false)} />}
    </>
  );
}
