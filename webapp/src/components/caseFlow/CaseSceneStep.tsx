import { useEffect, useRef } from 'react';
import { CaseStepScreen } from './CaseStepScreen';
import { CaseFlowFoot } from './caseFlowUi';
import { detectCrisisAny } from '../../utils/crisisMarkers';
import { LimitedTextarea } from '../../../../shared/src/components/LimitedTextarea';
import { DIARY_FIELD_MAX } from '../../../../shared/src/limits/textLimits';
import { NEED_NAMES_GEN } from '../../../../shared/src/needs/needNames';
import { useTr } from '../../utils/addressForm';

/**
 * Шаг 1 из 4 — единственное текстовое поле потока: момент своими словами,
 * без шаблонов сцен (владелец 2026-10-27). Кризисная детекция (правило №7)
 * стоит прямо в файле с полем: трипваер crisis-path.invariants ищет вызов
 * здесь; карточку рисует нижняя панель шага. `crisis` из хука покрывает
 * остальные поля потока, локальный вызов — сам текст на экране. Лента —
 * на листе шалфея (CaseStepScreen), а не отдельной строкой над полем.
 */
export function CaseSceneStep({
  lackedNeed,
  value,
  onChange,
  onBack,
  onNext,
  crisis,
  onHardNow,
}: {
  /** Разбор позвал трекер: чего не хватает несколько дней подряд. */
  lackedNeed?: string;
  value: string;
  onChange: (v: string) => void;
  onBack: () => void;
  onNext: () => void;
  crisis: boolean;
  onHardNow: () => void;
}) {
  const tr = useTr();
  const lacked = lackedNeed && NEED_NAMES_GEN[lackedNeed];
  const areaRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { areaRef.current?.focus(); }, []);
  return (
    <CaseStepScreen
      onBack={onBack} step={1} caution
      eyebrow="Что случилось · 1 из 4"
      title="Что случилось?"
      lede={lacked
        ? tr(`Несколько дней подряд не хватает ${lacked}. Вспомни один такой момент — хватит мелочи.`, `Несколько дней подряд не хватает ${lacked}. Вспомните один такой момент — хватит мелочи.`)
        : 'Крупное необязательно. Хватит мелочи: сообщение, взгляд, тишина в ответ.'}
    >
      <LimitedTextarea
        max={DIARY_FIELD_MAX}
        ref={areaRef}
        className="ds-textarea ds-textarea--prose cq-field"
        rows={5}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Например: сообщение прочитано час назад, ответа нет"
        aria-label="Что случилось?"
      />
      <p className="cq-faint">Подробности не нужны — дальше будут вопросы.</p>
      <CaseFlowFoot
        primaryLabel="Дальше"
        primaryDisabled={!value.trim()}
        onPrimary={onNext}
        crisis={crisis || detectCrisisAny(value)}
        onHardNow={onHardNow}
      />
    </CaseStepScreen>
  );
}
