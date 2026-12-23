import { useCallback } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api } from '../../api';
import { useSectionLoadFailure } from '../../components/settingsSheet/useSectionLoadFailure';

/** Заявка «стать терапевтом»: `undefined` — не пришла (грузится или сбой в `load`), `null` — её нет. */
export function useMyTherapistRequest() {
  const load = useSectionLoadFailure('therapist request');

  // Сбой ≠ «заявки нет»: иначе открылась бы форма и ушла вторая заявка.
  // eslint-disable-next-line react-hooks/exhaustive-deps -- attempt: «Повторить» перечитывает
  const fetcher = useCallback(() => api.getTherapistRequest().catch((e: unknown) => { load.fail(e); throw e; }), [load.fail, load.attempt]);
  const { data: req, setData: setReq } = useAsyncData<Awaited<ReturnType<typeof api.getTherapistRequest>> | undefined>(fetcher, undefined);

  return { req, setReq, load };
}
