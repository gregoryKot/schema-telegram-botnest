import { useEffect, useState } from 'react';
import { api, reportClientError } from '../../api';

/** Роль из профиля: у терапевта блок «Роль психолога» не нужен. null — загрузка; при сбое — false (секция остаётся). */
export function useIsTherapist(): boolean | null {
  const [isTherapist, setIsTherapist] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    api.getProfile()
      .then((p) => { if (alive) setIsTherapist(p.role === 'THERAPIST'); })
      .catch((e: unknown) => { reportClientError({ message: 'account role load failed', section: 'account', error: e }); if (alive) setIsTherapist(false); });
    return () => { alive = false; };
  }, []);
  return isTherapist;
}
