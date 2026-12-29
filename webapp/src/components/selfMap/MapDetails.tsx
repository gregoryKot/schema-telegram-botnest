import { useMemo } from 'react';
import { haptic } from '../../haptic';
import { useTr } from '../../utils/addressForm';
import { SelfMapLane } from './SelfMapLane';
import { SelfMapOrigins } from './SelfMapOrigins';
import { buildSelfMapIntro } from '../../../../shared/src/onboarding/onboardingExplainers';
import { buildMapLanes, mapIsEmpty, type MapInput, type MapLaneId } from '../../../../shared/src/map/mapVm';
import { buildOrigins, type OriginsInput } from '../../../../shared/src/map/mapOrigins';
import { caseNextStep, buildWhereIAm, type NextStepInput, type NextStepId } from '../../../../shared/src/case/caseNextStep';
import { glue } from '../../../../shared/src/utils/typo';

export interface MapDetailsProps {
  map: MapInput;
  next: NextStepInput;
  origins: OriginsInput;
  onPickMode: (modeId: string) => void;
  onPickSchema: (schemaId: string) => void;
  onOpenPatterns: () => void;
  onStartTest: () => void;
  onNextStep: (id: NextStepId) => void;
}

/** Шаги «что дальше», которых нет среди главных кнопок карты. */
const EXTRA_STEPS: NextStepId[] = ['build_card', 'coping_child', 'ysq_test', 'needs_week'];

// Пустая дорожка «кто держит» скрыта: свои слова уже показывает блок «Кто поддерживает».
const EMPTY_HINTS: Record<MapLaneId, string> = {
  healthy: '',
  stage: '',
  backstage: 'Откроется из разбора, где за той частью, что вышла вперёд, окажется ещё одна.',
};

/** «Подробнее о карте»: объяснение, дорожки, «Откуда тянется» и приметы. */
export function MapDetails({ map, next, origins, onPickMode, onPickSchema, onOpenPatterns, onStartTest, onNextStep }: MapDetailsProps) {
  const tr = useTr();
  const lanes = useMemo(() => buildMapLanes(map), [map]);
  const originsView = useMemo(() => buildOrigins(origins), [origins]);
  const step = caseNextStep(next, tr);
  const whereIAm = glue(buildWhereIAm(next, tr));
  const empty = mapIsEmpty(map);
  const showOrigins = !empty || originsView.items.length > 0;
  // Строка «Пройти тест на схемы» уже есть в «Откуда тянется» — вторым входом не повторяется.
  const extra = EXTRA_STEPS.includes(step.id) && !(step.id === 'ysq_test' && showOrigins && originsView.empty === 'test');

  return (
    <>
      <p className="sm-note">{glue(buildSelfMapIntro(tr))}</p>
      {lanes.map((lane) => (
        <SelfMapLane key={lane.id} lane={lane} emptyHint={EMPTY_HINTS[lane.id]} onPickMode={onPickMode} />
      ))}
      {showOrigins && (
        <SelfMapOrigins view={originsView} onPickSchema={onPickSchema} onStartTest={onStartTest} onOpenPatterns={onOpenPatterns} />
      )}
      {step.id === 'ysq_test' && step.hint && <p className="sm-note">{glue(step.hint)}</p>}
      {!empty && <p className="sm-note">{tr('Это части, а не ты целиком.', 'Это части, а не вы целиком.')}</p>}
      {whereIAm && <p className="sm-note">{whereIAm}</p>}
      {extra && (
        <button type="button" className="ds-link sm-link" onClick={() => { haptic.tap(); onNextStep(step.id); }}>
          {glue(step.time ? `${step.label} · ${step.time}` : step.label)}
        </button>
      )}
      <button type="button" className="ds-link sm-link" onClick={onOpenPatterns}>Все режимы и схемы →</button>
    </>
  );
}
