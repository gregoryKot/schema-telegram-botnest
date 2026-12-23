import { useCallback, useState } from 'react';
import { useAsyncData } from '../../../../hooks/useAsyncData';
import { api, reportClientError } from '../../../../api';
import type { OwnTemplateView } from '../../../../../../shared/src/therapy/path/ownTemplate';
import { trackPathTemplateDeleted } from '../../../../../../shared/src/share/pathAnalytics';

/** Личные шаблоны терапевта: `list === undefined` — грузится, `failed` — не пришли; удаление — по одному, с событием. */
export function useOwnTemplates() {
  const fetcher = useCallback(async () => {
    try {
      return (await api.getPathTemplates()).templates;
    } catch (e) {
      reportClientError({ message: 'path templates load failed', section: 'therapist.path', error: e });
      throw e;
    }
  }, []);
  const { data: list, failed, setData: setList } = useAsyncData<OwnTemplateView[] | undefined>(fetcher, undefined);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const remove = async (id: number): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    setError('');
    try {
      await api.deletePathTemplate(id);
      trackPathTemplateDeleted(api);
      setList((cur) => cur?.filter((t) => t.id !== id));
      return true;
    } catch (e) {
      reportClientError({ message: 'path template delete failed', section: 'therapist.path', error: e });
      setError('Не удалось удалить шаблон');
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { list, failed, busy, error, remove, clearError: () => setError('') };
}

export type OwnTemplates = ReturnType<typeof useOwnTemplates>;
