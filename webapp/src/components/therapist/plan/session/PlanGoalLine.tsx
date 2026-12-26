import { useState } from 'react';
import { SaveStatusLine } from '../../../../../../shared/src/therapy/SaveStatusLine';
import { useTr } from '../../../../utils/addressForm';
import { ConceptArea } from '../../concept/ConceptArea';
import type { ClientDetail } from '../../clientSheetTypes';

/**
 * Цель терапии тихой строкой. Это поле `goals` концептуализации: правка идёт тем же `patchConcept` и тем же
 * автосохранением, поэтому видна и в «Концептуализации», и на «Обзоре». Не загрузилась — правка закрыта.
 */
export function PlanGoalLine({ detail }: { detail: ClientDetail }) {
  const tr = useTr();
  const { localConcept, concept, conceptLoad, patchConcept } = detail;
  const goals = (localConcept.goals ?? concept?.goals ?? '') as string;
  const [editing, setEditing] = useState(false);
  if (conceptLoad.failed) {
    return (
      <p className="ps-goalline">
        Цель не загрузилась.
        <button type="button" className="ps-link" disabled={conceptLoad.reloading} onClick={detail.reloadConcept}>Повторить</button>
      </p>
    );
  }
  if (editing) {
    return (
      <div className="ps-goaledit">
        <ConceptArea
          label="Цель" className="pl-goal-area" rows={1} value={goals} onChange={(v) => patchConcept({ goals: v })}
          placeholder={tr('К чему идёт работа: запиши, что должно измениться', 'К чему идёт работа: запишите, что должно измениться')}
        />
        <SaveStatusLine status={detail.saveStatus} savedAt={detail.savedAt} onRetry={detail.retrySave} errorText={detail.conceptError || undefined} />
        <button type="button" className="ps-link" onClick={() => setEditing(false)}>Готово</button>
      </div>
    );
  }
  const filled = goals.trim() !== '';
  return (
    <p className="ps-goalline">
      {filled && <span>Цель: {goals}</span>}
      <button type="button" className="ps-link" onClick={() => setEditing(true)}>{filled ? 'Изменить' : '+ Цель терапии'}</button>
    </p>
  );
}
