import { PLAN_RUBRICS, PLAN_RUBRIC_LABEL, type PlanRubric } from '../../../../../shared/src/therapy/plan/planItem';
import '../../../styles/therapist-tabs.css'; // .pl-form-rubric — и в листе «В план» из справочника

/** Выбор рубрики плана: eyebrow и капсулы, выбрана одна (свой пункт и «В план» из справочника). */
export function PlanRubricPick({ label, value, onChange }: { label: string; value: PlanRubric; onChange: (r: PlanRubric) => void }) {
  return (
    <div className="pl-form-rubric">
      <span className="ds-label" aria-hidden="true">{label}</span>
      <div className="pl-rubrics" role="radiogroup" aria-label={label}>
        {PLAN_RUBRICS.map((r) => (
          <button key={r} type="button" role="radio" aria-checked={r === value} onClick={() => onChange(r)}
            className={`ds-chip ds-chip--toggle${r === value ? ' is-on' : ''}`}>{PLAN_RUBRIC_LABEL[r]}</button>
        ))}
      </div>
    </div>
  );
}
