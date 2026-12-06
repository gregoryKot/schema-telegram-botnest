import type { TherapyPlanItem } from '@prisma/client';
import {
  decryptRecord,
  encryptRecord,
  type EncryptSchema,
} from '../utils/crypto-record';
import type { PlanItemView } from './therapy-plan.types';

const PLAN_SCHEMA: EncryptSchema = {
  strings: ['text'],
  model: 'TherapyPlanItem',
};

// Схема и обе стороны шифрования — в одном модуле: реестр шифрования сверяет этот файл.
export const encryptPlan = <T extends Record<string, unknown>>(data: T): T =>
  encryptRecord(data, PLAN_SCHEMA);

// Старый источник пункта (до адресов) — тремя полями или null; адрес из него строит shared (planAddress.ts).
export const planSource = (r: {
  sourceKind: string | null;
  sourceId: string | null;
  sourceField: string | null;
}): PlanItemView['source'] =>
  r.sourceKind && r.sourceId && r.sourceField
    ? { kind: r.sourceKind, id: r.sourceId, field: r.sourceField }
    : null;

// Одна расшифровка на все ответы: список, создание и правка отдают одну форму.
export function toView(
  row: TherapyPlanItem & { task?: { done: boolean | null } | null },
): PlanItemView {
  const r = decryptRecord(row, PLAN_SCHEMA);
  return {
    id: r.id,
    clientId: String(r.clientId),
    rubric: r.rubric,
    text: r.text,
    status: r.status,
    position: r.position,
    sourceAddress: r.sourceAddress,
    source: planSource(r),
    taskId: r.taskId,
    taskDone: row.task ? row.task.done : null,
    phaseId: r.phaseId,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}
