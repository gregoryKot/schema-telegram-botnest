import { useState } from 'react';
import { api, reportClientError, type UserId } from '../../../../api';
import { trackPathTemplateSaved } from '../../../../../../shared/src/share/pathAnalytics';

/** Запрос «сохранить путь шаблоном»: занятость, отказ словами, готово. */
export function useSaveTemplate(clientId: UserId, phases: number) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const save = async (name: string) => {
    const clean = name.trim();
    if (!clean || busy) return;
    setBusy(true);
    setError('');
    try {
      await api.savePathAsTemplate(clientId, clean);
      trackPathTemplateSaved(api, phases);
      setSaved(true);
    } catch (e) {
      reportClientError({ message: 'path template save failed', section: 'therapist.path', error: e });
      setError('Не удалось сохранить шаблон');
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, saved, save };
}
