import { SaveStatusLine } from '../../../../../shared/src/therapy/SaveStatusLine';
import { useTr } from '../../../utils/addressForm';
import { PAPER_HUE } from '../../../../../shared/src/theme/signKeys';
import { hueStyle } from '../../../lib/tone';
import { ConceptArea } from '../concept/ConceptArea';
import { BlankSection } from '../blank/BlankSection';
import type { ClientDetail } from '../clientSheetTypes';

/**
 * Шапка «Плана работы» — цель терапии. Это поле `goals` концептуализации, а не копия: правка идёт тем же
 * `patchConcept` и тем же автосохранением (useConceptAutosave), поэтому видна и в «Концептуализации», и на
 * «Обзоре». Концептуализация не загрузилась — правка закрыта (сбой ≠ пусто), остаётся «Повторить». Пустое поле — плейсхолдер, ссылка «из концептуализации» — у заполненного.
 * Вид — лист бумаги раздела «Цель терапии», сама цель serif-строкой без рамки (поле видно по фокусу).
 */
export function PlanGoals({ detail }: { detail: ClientDetail }) {
  const tr = useTr();
  const { localConcept, concept, conceptLoad, patchConcept, setClientTab } = detail;
  const goals = (localConcept.goals ?? concept?.goals ?? '') as string;
  return (
    <BlankSection sign="horizon" title="Цель терапии" meta={<SaveStatusLine status={detail.saveStatus} savedAt={detail.savedAt} onRetry={detail.retrySave} errorText={detail.conceptError || undefined} align="right" />}>
      <div className="pp-paper tcp-sheet-text pl-goals" style={hueStyle(PAPER_HUE.moss)}>
        {conceptLoad.failed ? (
          <div className="pl-fail">
            <span className="tb-meta">Цель не загрузилась.</span>
            <button type="button" className="ds-link" disabled={conceptLoad.reloading} onClick={detail.reloadConcept}>Повторить</button>
          </div>
        ) : (
          <ConceptArea
            label="Цель" className="pl-goal-area" rows={1} value={goals} onChange={(v) => patchConcept({ goals: v })}
            placeholder={tr('К чему идёт работа: запиши, что должно измениться', 'К чему идёт работа: запишите, что должно измениться')}
          />
        )}
        {goals.trim() !== '' && <button type="button" className="ds-link pl-goal-link" onClick={() => setClientTab('concept')}>из концептуализации →</button>}
      </div>
    </BlankSection>
  );
}
