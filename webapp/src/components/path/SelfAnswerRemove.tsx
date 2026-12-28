import { useState } from 'react';
import { api, reportClientError } from '../../api';
import { HistoryConfirmDialog } from '../HistoryConfirmDialog';
import { useTr } from '../../utils/addressForm';

/** «Убрать эту фразу» с подтверждением: на карте и в «Тёплых словах». */
export function SelfAnswerRemove({ id, onRemoved, className = '' }: { id: number; onRemoved: () => void; className?: string }) {
  const tr = useTr();
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const run = async () => {
    setFailed(false);
    try {
      await api.deleteSelfAnswer(id);
    } catch (error) {
      reportClientError({ message: 'self answer delete failed', section: 'reply', error });
      setFailed(true);
      return false;
    }
    onRemoved();
    return true;
  };
  return (
    <>
      <button type="button" className={`ds-link ds-link--danger ${className}`.trim()} onClick={() => setAsking(true)}>Убрать эту фразу</button>
      {asking && (
        <HistoryConfirmDialog
          danger
          title="Убрать эту фразу?"
          message="Она удалится насовсем."
          confirmLabel="Убрать"
          busyLabel="Убираю…"
          error={failed ? tr('Не удалось убрать. Проверь связь и попробуй ещё раз.', 'Не удалось убрать. Проверьте связь и попробуйте ещё раз.') : undefined}
          run={run}
          onCancel={() => setAsking(false)}
        />
      )}
    </>
  );
}
