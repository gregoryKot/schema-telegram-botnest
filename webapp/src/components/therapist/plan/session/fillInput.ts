import type { SessionFillInput } from '../../../../../../shared/src/therapy/path/fillSession';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import type { PhaseRow } from '../path/pathView';

/** Что отдать fillSession для фазы; row null — вне фаз. */
export const fillInput = (row: PhaseRow | null, items: PlanItem[], titleOf: SessionFillInput['titleOf']): SessionFillInput =>
  ({ phaseId: row?.phase.id ?? null, tpl: row?.tpl ?? null, items, titleOf });
