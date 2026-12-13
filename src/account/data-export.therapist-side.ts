// Часть выгрузки «моя работа как терапевта» (ключ therapistId). Решения — в
// export-policy.therapist.ts. В файле — только строки, где человек сам терапевт.
import { decryptExport } from './export-decrypt';
import {
  THERAPIST_EXPORT_POLICY,
  THERAPY_PATH_PHASE_SCHEMA,
  undeclaredEncFields,
} from './export-policy.therapist';
import { conceptView } from '../therapy/concept-store';

type Row = Record<string, unknown>;
type Delegate = {
  findMany(args: {
    where: { therapistId: bigint };
    include?: unknown;
  }): Promise<Row[]>;
};

export const THERAPIST_EXPORT_PREFIX = 'asTherapist.';

export async function exportTherapistSide(
  prisma: unknown,
  userId: bigint,
): Promise<Record<string, Row[]>> {
  const broken = undeclaredEncFields();
  if (broken.length)
    throw new Error(
      'export-policy.therapist рассинхронизирован: ' + broken.join(', '),
    );
  const data: Record<string, Row[]> = {};
  for (const [model, d] of Object.entries(THERAPIST_EXPORT_POLICY)) {
    const key = model[0].toLowerCase() + model.slice(1);
    const delegate = (prisma as Record<string, Delegate>)[key];
    const rows = await delegate.findMany({
      where: { therapistId: userId },
      ...(model === 'TherapyPath' && { include: { phases: true } }),
    });
    const out = rows.map((r): Row => {
      // Ответ API пару не несёт (Т8), выгрузке терапевта она нужна.
      const pair = { therapistId: r.therapistId, clientId: r.clientId };
      if (d.concept) return { ...pair, ...conceptView(r as never, r.history) };
      let row: Row = d.schema ? decryptExport(r, d.schema) : { ...r };
      if (model === 'TherapyPath' && Array.isArray(r.phases))
        row = {
          ...row,
          phases: (r.phases as Row[]).map((p) =>
            decryptExport(p, THERAPY_PATH_PHASE_SCHEMA),
          ),
        };
      for (const col of Object.keys(d.omit ?? {})) delete row[col];
      return row;
    });
    if (out.length) data[THERAPIST_EXPORT_PREFIX + model] = out;
  }
  return data;
}
