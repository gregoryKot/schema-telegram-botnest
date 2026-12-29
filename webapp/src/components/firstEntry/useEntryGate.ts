import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { isConsentConfirmed } from '../../hooks/consentSeen';
import { useConsentGate } from '../../hooks/useConsentGate';
import { keepLaunchInvite } from '../../hooks/useStartParam';
import { isWhySeen } from '../../sections/today/whySeen';
import { shouldAskAddressForm } from '../../../../shared/src/settings/addressFormPrompt';
import { ADDRESS_FORM_KEY } from '../../../../shared/src/utils/addressFormCache';
import { readLocal } from '../../../../shared/src/utils/safeLocalStorage';
import { useFirstEntry } from './useFirstEntry';

/** Дольше силуэт не держим: сервер молчит — кабинет открывается без окна. */
export const ENTRY_WAIT_MS = 4000;

const isEntryKnown = () => isConsentConfirmed() && isWhySeen() && !shouldAskAddressForm(readLocal(ADDRESS_FORM_KEY));

/**
 * Решение о первом входе — до кабинета: пока `hold`, AppShell держит силуэт. Решено в прошлый заход — не ждём.
 * `ready` — кабинету больше нечего ждать, кроме этого решения.
 */
export function useEntryGate(ready: boolean) {
  const { search } = useLocation();
  // Код из ссылки — в хранилище до решения: приглашённому путь новичка не показываем.
  useEffect(() => { keepLaunchInvite(search); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- только адрес, с которым страница открыта

  const [known] = useState(isEntryKnown);
  const [expired, setExpired] = useState(false);
  const [open, setOpen] = useState(known);
  useEffect(() => {
    const timer = setTimeout(() => setExpired(true), ENTRY_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  const consent = useConsentGate();
  const first = useFirstEntry(consent.state, known, open);
  const undecided = first.state === 'checking';
  if (ready && expired && undecided && !open) setOpen(true);

  return { first, accept: consent.accept, acceptFailed: consent.failed, hold: undecided && !open };
}

export type EntryGate = ReturnType<typeof useEntryGate>;
