import { useState } from 'react';
export { useFormerTasks } from './useFormerTasks';
import { HistoryConfirmDialog } from '../../components/HistoryConfirmDialog';

// «Убрать» у задания бывшего терапевта (К5 #1973): история остаётся по умолчанию, стереть насовсем — по подтверждению.
// Кнопка стоит рядом со строкой, не внутри неё. Не вышло — окно остаётся, повторить можно.
export function RemoveFormerTask({ id, former }: { id: number; former: { ids: ReadonlySet<number>; remove: (id: number) => Promise<unknown> } }) {
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!former.ids.has(id)) return null;
  return (
    <>
      <button type="button" className="ds-link sk-task-remove" onClick={() => { setFailed(false); setAsking(true); }}>Убрать</button>
      {asking && (
        <HistoryConfirmDialog
          title="Убрать задание?"
          message="Задание бывшего терапевта сотрётся насовсем. Вернуть его не получится."
          confirmLabel="Убрать" busyLabel="Убираем…"
          error={failed ? 'Не получилось убрать.' : undefined}
          run={() => former.remove(id).then(() => true, () => { setFailed(true); return false; })}
          onConfirm={() => {}} onCancel={() => setAsking(false)}
        />
      )}
    </>
  );
}
