// Загрузка и автосохранение документа одной пары. Ошибка загрузки и нечитаемый
// шифротекст закрывают запись: пустой экран не должен затереть записанное.
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, reportClientError, type UserId } from '../../../api';
import { usePendingSave } from '../../../../../shared/src/utils/usePendingSave';
import { sameId } from '../../../../../shared/src/utils/sameId';
import { saveChapters, type FcBase } from './fcSave';
import type { Doc } from './fcTypes';

const SECTION = 'therapist.fullConcept';
export type FcLoad = 'loading' | 'ready' | 'failed' | 'unreadable';
export type FcSaveState = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

export function useFullConcept(clientId: UserId) {
  const [load, setLoad] = useState<FcLoad>('loading');
  const [doc, setDoc] = useState<Doc>({});
  const [saveState, setSaveState] = useState<FcSaveState>('idle');
  const [attempt, setAttempt] = useState(0);
  const docRef = useRef<Doc>({});
  const baseRef = useRef<FcBase>({ data: {}, version: null });

  const show = useCallback((next: Doc) => { docRef.current = next; setDoc(next); }, []);

  useEffect(() => {
    let alive = true;
    api.getFullConcept(clientId, { fresh: true }).then(
      (view) => {
        if (!alive) return;
        baseRef.current = { data: view.data, version: view.version };
        show(view.data);
        setLoad(view.unreadable ? 'unreadable' : 'ready');
      },
      (error: unknown) => {
        if (!alive) return;
        setLoad('failed');
        reportClientError({ message: 'full concept load failed', section: SECTION, error });
      },
    );
    return () => { alive = false; };
  }, [clientId, attempt, show]);

  const saver = usePendingSave<UserId, null>({
    delayMs: 700,
    serial: true,
    isSameKey: sameId,
    send: async (id, _, { leaving }) => {
      setSaveState('saving');
      try {
        baseRef.current = await saveChapters(api, id, baseRef.current, () => docRef.current, show, leaving);
        setSaveState('saved');
      } catch (error) {
        setSaveState('error');
        reportClientError({ message: 'full concept save failed', section: SECTION, error });
      }
    },
    onLeaveError: (error) => reportClientError({ message: 'full concept leave save failed', section: SECTION, error }),
  });

  function change(next: Doc) {
    if (load !== 'ready') return;
    show(next);
    setSaveState('pending');
    saver.schedule(clientId, null);
  }

  return {
    load, doc, saveState, change,
    /** Свежий документ для записи из обработчиков, чей рендер уже устарел. */
    current: () => docRef.current,
    retrySave: () => { saver.schedule(clientId, null); saver.flush(); },
    reload: () => { setLoad('loading'); setAttempt((n) => n + 1); },
  };
}
