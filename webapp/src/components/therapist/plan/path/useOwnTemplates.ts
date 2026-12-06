import { useEffect, useRef, useState } from 'react';
import { api, reportClientError } from '../../../../api';
import type { OwnTemplateView } from '../../../../../../shared/src/therapy/path/ownTemplate';
import { trackPathTemplateDeleted } from '../../../../../../shared/src/share/pathAnalytics';

/** Личные шаблоны терапевта: `list === undefined` — грузится, `failed` — не пришли; удаление — по одному, с событием. */
export function useOwnTemplates() {
  const [list, setList] = useState<OwnTemplateView[] | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    Promise.resolve().then(() => api.getPathTemplates()).then(
      (res) => { if (alive.current) setList(res.templates); },
      (e: unknown) => {
        if (!alive.current) return;
        setFailed(true);
        reportClientError({ message: 'path templates load failed', section: 'therapist.path', error: e });
      },
    );
    return () => { alive.current = false; };
  }, []);

  const remove = async (id: number): Promise<boolean> => {
    if (busy) return false;
    setBusy(true);
    setError('');
    try {
      await api.deletePathTemplate(id);
      trackPathTemplateDeleted(api);
      if (alive.current) setList((cur) => cur?.filter((t) => t.id !== id));
      return true;
    } catch (e) {
      reportClientError({ message: 'path template delete failed', section: 'therapist.path', error: e });
      if (alive.current) setError('Не удалось удалить шаблон');
      return false;
    } finally {
      if (alive.current) setBusy(false);
    }
  };
  return { list, failed, busy, error, remove, clearError: () => setError('') };
}

export type OwnTemplates = ReturnType<typeof useOwnTemplates>;
