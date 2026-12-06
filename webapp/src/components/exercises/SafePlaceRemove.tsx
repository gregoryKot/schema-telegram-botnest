import { useState } from 'react';
import { api, reportClientError } from '../../api';
import { HistoryConfirmDialog } from '../HistoryConfirmDialog';
import { useTr } from '../../utils/addressForm';

// «Убрать место»: тихая кнопка + подтверждение (удаление необратимо). Сбой сети остаётся в диалоге.
export function SafePlaceRemove({ onRemoved }: { onRemoved: () => void }) {
  const tr = useTr();
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const run = async () => {
    setFailed(false);
    try {
      await api.deleteSafePlace();
    } catch (e) {
      reportClientError({ message: 'safe place: удаление не прошло', section: 'exercises', error: e });
      setFailed(true);
      return false;
    }
    onRemoved();
    return true;
  };
  return (
    <>
      <button type="button" className="ds-btn ds-btn--secondary" onClick={() => setAsking(true)}>
        Удалить место
      </button>
      {asking && (
        <HistoryConfirmDialog
          danger
          title="Удалить безопасное место?"
          message="Описание места удалится насовсем: вернуть его будет нельзя."
          confirmLabel="Удалить"
          busyLabel="Удаляю…"
          error={failed ? tr('Не удалось удалить. Проверь связь и попробуй ещё раз.', 'Не удалось удалить. Проверьте связь и попробуйте ещё раз.') : undefined}
          run={run}
          onCancel={() => setAsking(false)}
        />
      )}
    </>
  );
}
