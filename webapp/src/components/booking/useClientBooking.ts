import { useCallback } from 'react';
import { useReportedData } from '../../hooks/useAsyncData';
import { api, type ClientBookingOverview } from '../../api';
import { retryOnce } from '../../../../shared/src/booking/retryOnce';

const fetchOverview = () => retryOnce(api.getClientBooking);

/**
 * Запись из приложения в «Мой терапевт» (#546): можно ли записаться и свои
 * ближайшие брони — GET /api/client-booking, с одним повтором. `overview === null` — не пришло
 * и после повтора: карточка показывает дату от терапевта, а не выдуманное «записей нет».
 * `reload` — после новой записи, чтобы «Ближайшая сессия» взялась из брони.
 */
export function useClientBooking(): { overview: ClientBookingOverview | null; reload: () => void } {
  const { data, failed, reload } = useReportedData<ClientBookingOverview | null>('booking.client', fetchOverview, null);
  return { overview: failed ? null : data, reload: useCallback(() => void reload(), [reload]) };
}
