import { useMemo } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../auth/authContext';
import { readCachedForm } from '../../../../shared/src/utils/addressFormCache';
import { AddressFormContext } from '../../utils/addressForm';
import { FirstLogin } from './FirstLogin';
import type { FirstLoginVia } from './useFirstLoginAnswer';

/** Вопрос вне AddressFormProvider (настроек до входа нет): форма обращения — из кэша, как у LoginRoute. */
export function FirstLoginGate({ via }: { via: FirstLoginVia }) {
  const form = useMemo(() => ({ form: readCachedForm(), setForm: () => {} }), []);
  return <AddressFormContext.Provider value={form}><FirstLogin via={via} /></AddressFormContext.Provider>;
}

/** /auth/first?via=… — сюда ведёт возврат из VK ID или Яндекс ID с незнакомым входом. */
export function FirstLoginPage() {
  const { search } = useLocation();
  const { isAuthenticated } = useAuth();
  const via = new URLSearchParams(search).get('via');
  if (via !== 'vk' && via !== 'yandex') return <Navigate to={isAuthenticated ? '/today' : '/login'} replace />;
  return <FirstLoginGate via={via} />;
}
