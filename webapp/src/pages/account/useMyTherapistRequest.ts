import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useSectionLoadFailure } from '../../components/settingsSheet/useSectionLoadFailure';

/** Заявка «стать терапевтом»: `undefined` — не пришла (грузится или сбой в `load`), `null` — её нет. */
export function useMyTherapistRequest() {
  const [req, setReq] = useState<Awaited<ReturnType<typeof api.getTherapistRequest>> | undefined>(undefined);
  const load = useSectionLoadFailure('therapist request');

  // Сбой ≠ «заявки нет»: иначе открылась бы форма и ушла вторая заявка.
  useEffect(() => {
    api.getTherapistRequest().then(setReq).catch(load.fail);
  }, [load.fail, load.attempt]);

  return { req, setReq, load };
}
