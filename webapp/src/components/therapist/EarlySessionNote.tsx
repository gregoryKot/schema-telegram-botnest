import { useCallback, useEffect, useRef } from 'react';
import { useReportedData } from '../../hooks/useAsyncData';
import { api } from '../../api';
import type { UserId } from '../../../../shared/src/userId';
import type { TherapistNoteOne } from '../../../../shared/src/api/entryApi';
import { SkeletonLines } from '../Skeleton';
import { SessionNoteRow } from './SessionNoteRow';
import { hasCustomMode, useCustomModeNames } from './useCustomModeNames';

/**
 * Запись сессии за пределами страницы заметок (сервер отдаёт последние 100):
 * к ней пришли из журнала «На сессиях», поэтому она грузится по id и встаёт
 * под архивом, в конце — она раньше всех показанных.
 */
export function EarlySessionNote({ clientId, noteId, onDelete, onMissing }: {
  clientId: UserId; noteId: number;
  /** «Удалить» в строке: подтверждение и само удаление — у архива, общие с показанными записями. */
  onDelete?: (found: TherapistNoteOne) => void; onMissing?: () => void; // 404 — записи нет: архив молча снимает фокус
}) {
  const fetcher = useCallback((): Promise<TherapistNoteOne | 'missing'> => api.getTherapistNote(clientId, noteId).catch((e: unknown) => {
    if ((e as { status?: unknown } | null)?.status === 404 /* ApiError */) return 'missing' as const;
    throw e;
  }), [clientId, noteId]);
  const { data, failed, retry } = useReportedData<TherapistNoteOne | 'missing' | undefined>('therapist.earlyNote', fetcher, undefined);
  const found = data === 'missing' ? (onMissing ? undefined : null) : failed ? null : data; // undefined — грузится, null — не загрузилась
  useEffect(() => { if (data === 'missing') onMissing?.(); }, [data]); // eslint-disable-line react-hooks/exhaustive-deps -- onMissing: новая функция на каждый рендер
  const ref = useRef<HTMLDivElement>(null);
  const customModes = useCustomModeNames(!!found && hasCustomMode(found.note.work));
  useEffect(() => { ref.current?.scrollIntoView?.({ block: 'center' }); }, [found]);

  if (found) return <SessionNoteRow rowRef={ref} note={found.note} number={found.number} focus customModes={customModes} onDelete={onDelete && (() => onDelete(found))} />;
  return (
    <div ref={ref}>
      <div className="ds-label">Более ранняя запись</div>
      {found === undefined ? <SkeletonLines widths={['40%', '90%', '70%']} /> : (
        <div className="tb-journal-empty">
          <div className="tb-meta" role="status">Запись не загрузилась.</div>
          <button type="button" className="tb-journal-link" onClick={() => void retry()}>Повторить</button>
        </div>
      )}
    </div>
  );
}
