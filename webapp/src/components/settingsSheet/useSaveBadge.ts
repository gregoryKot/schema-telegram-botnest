import { useCallback, useState } from 'react';
import { FLASH_ERR_MS, FLASH_OK_MS, useTimedFlag } from '../../../../shared/src/hooks/useTimedFlag';

// Бейдж «Сохранено ✓ / Не сохранилось» в шапке настроек сайта. QA 2026-11
// (М3): текст и цвет зависели от флага ошибки, а видимость — от любого из
// двух флагов. Флаг ошибки гас раньше конца анимации исчезновения, и на
// последние 0,3 с бейдж «Не сохранилось» перекрашивался в зелёное
// «Сохранено ✓». Теперь вид — последний исход, а гаснет только видимость.
export type SaveOutcome = 'ok' | 'err';

export function useSaveBadge() {
  const [savedOn, flashSavedOn] = useTimedFlag(FLASH_OK_MS);
  const [errorOn, flashErrorOn] = useTimedFlag(FLASH_ERR_MS);
  const [outcome, setOutcome] = useState<SaveOutcome>('ok');

  const [shot, setShot] = useState(0); // номер вспышки: повторная озвучивается заново

  const flashSaved = useCallback(() => {
    setOutcome('ok');
    setShot((n) => n + 1);
    flashSavedOn();
  }, [flashSavedOn]);
  const flashError = useCallback(() => {
    setOutcome('err');
    setShot((n) => n + 1);
    flashErrorOn();
  }, [flashErrorOn]);

  return { visible: savedOn || errorOn, outcome, shot, flashSaved, flashError };
}
