import { useCallback, useRef, useState } from 'react';

/**
 * «Сохраняю → готово/ошибка»: повторный `run` до конца предыдущего игнорируется (guard на ref, не на state:
 * замыкание в одном тике устаревшее). true — успех, false — ошибка. */
export function useSavingAction() {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const inFlight = useRef(false);

  const run = useCallback(async (fn: () => Promise<void>): Promise<boolean> => {
    if (inFlight.current) return false;
    inFlight.current = true;
    setSaving(true);
    setError(false);
    try {
      await fn();
      return true;
    } catch {
      setError(true);
      return false;
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }, []);

  /** Сбросить ошибку — например, при повторном открытии формы после «готово». */
  const reset = useCallback(() => setError(false), []);

  return { saving, error, run, reset };
}
