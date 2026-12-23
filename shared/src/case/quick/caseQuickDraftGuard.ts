// Форма черновика «Что случилось» из localStorage.
import { isRecord } from '../../utils/localJson';
import { CASE_BODY_CHIPS } from '../caseBodyChips';
import type { CaseQuickStep } from './caseQuick';
import type { CaseQuickDraft } from './caseQuickDraft';

const STEPS: Record<CaseQuickStep, true> = {
  scene: true,
  feel: true,
  steady: true,
  impulse: true,
  need: true,
  result: true,
  modes: true,
  done: true,
};

const isKey = (table: object, x: unknown): boolean =>
  typeof x === 'string' && Object.prototype.hasOwnProperty.call(table, x);
const isStrings = (v: unknown): boolean =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');
const isText = (v: unknown): boolean => typeof v === 'string';

/** Поля может не быть (черновик старше поля) — но чужой тип у поля не проходит. */
export function isQuickDraft(v: unknown): v is CaseQuickDraft {
  if (!isRecord(v) || typeof v.step !== 'string' || !isKey(STEPS, v.step))
    return false;
  const fits = (field: string, ok: (x: unknown) => boolean) =>
    v[field] === undefined || ok(v[field]);
  return (
    ['scene', 'bodyOwn', 'impulseOwn', 'needId', 'modeId'].every((f) =>
      fits(f, isText),
    ) &&
    ['bodyChipIds', 'impulseChipIds'].every((f) => fits(f, isStrings)) &&
    fits('gateId', (x) => x === null || isKey(CASE_BODY_CHIPS, x))
  );
}
