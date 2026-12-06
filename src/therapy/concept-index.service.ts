import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { decryptConceptFields } from './concept-store';

export interface ConceptIndexEntry {
  clientId: string;
  modeIds: string[];
  schemaIds: string[];
  concernIds: string[];
  /** Адреса справочника, из которых взяты пункты плана (кроме снятых); разбирает фронт (planAddress.ts). */
  planAddresses: string[];
}

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

type PlanSourceRow = {
  clientId: bigint;
  sourceAddress: string | null;
  sourceKind: string | null;
  sourceId: string | null;
  sourceField: string | null;
};

// Пункт до адресов — тем же форматом `вид:id/поле`, что formatAddress в shared.
const planAddress = (r: PlanSourceRow): string | null =>
  r.sourceAddress ??
  (r.sourceKind && r.sourceId && r.sourceField
    ? `${r.sourceKind}:${r.sourceId}/${r.sourceField}`
    : null);

// Какие режимы, схемы и запросы случая отмечены у каждого клиента терапевта и из каких записей
// справочника взяты пункты его плана: «у кого из клиентов это есть» в Справочнике. Клиенты — только
// по активным связям (как getClients в therapy-relations.service.ts).
@Injectable()
export class ConceptIndexService {
  constructor(private readonly prisma: PrismaService) {}

  async index(therapistId: bigint): Promise<ConceptIndexEntry[]> {
    const relations = await this.prisma.therapyRelation.findMany({
      where: { therapistId, status: 'active' },
      select: { clientId: true },
    });
    const clientIds = relations.flatMap((r) =>
      r.clientId === null ? [] : [r.clientId],
    );
    if (!clientIds.length) return [];
    const [rows, plan] = await Promise.all([
      this.prisma.clientConceptualization.findMany({
        where: { therapistId, clientId: { in: clientIds } },
        select: {
          clientId: true,
          modeIds: true,
          schemaIds: true,
          concernIds: true,
        },
      }),
      this.prisma.therapyPlanItem.findMany({
        where: {
          therapistId,
          clientId: { in: clientIds },
          status: { not: 'dropped' },
          OR: [{ sourceAddress: { not: null } }, { sourceKind: { not: null } }],
        },
        select: {
          clientId: true,
          sourceAddress: true,
          sourceKind: true,
          sourceId: true,
          sourceField: true,
        },
      }),
    ]);
    const byClient = new Map<string, ConceptIndexEntry>();
    const entry = (clientId: bigint) => {
      const key = String(clientId);
      let e = byClient.get(key);
      if (!e) {
        e = {
          clientId: key,
          modeIds: [],
          schemaIds: [],
          concernIds: [],
          planAddresses: [],
        };
        byClient.set(key, e);
      }
      return e;
    };
    for (const row of rows) {
      const f = decryptConceptFields(row);
      const modeIds = strings(f.modeIds);
      const schemaIds = strings(f.schemaIds);
      const concernIds = strings(f.concernIds);
      if (modeIds.length || schemaIds.length || concernIds.length)
        Object.assign(entry(row.clientId), { modeIds, schemaIds, concernIds });
    }
    for (const item of plan) {
      const address = planAddress(item);
      const e = address ? entry(item.clientId) : null;
      if (e && address && !e.planAddresses.includes(address))
        e.planAddresses.push(address);
    }
    return [...byClient.values()];
  }
}
