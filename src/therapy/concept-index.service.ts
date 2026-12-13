import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { caseworkTitles, type CaseworkTitle } from './casework-titles';
import { decryptConceptFields } from './concept-store';
import type { PlanItemView } from './therapy-plan.types';
import { planSource } from './therapy-plan.view';

export interface ConceptIndexEntry {
  clientId: string;
  /** Код карточки (urlCode): по нему фронт сопоставляет запись с клиентом вместо id (Т8). */
  urlCode: string;
  modeIds: string[];
  schemaIds: string[];
  concernIds: string[];
  /** Источники пунктов плана (кроме снятых), без повторов; адрес записи из них строит фронт (planItemAddress). */
  planSources: Pick<PlanItemView, 'sourceAddress' | 'source'>[];
}

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

// Какие режимы, схемы и запросы случая отмечены у каждого клиента терапевта и из каких записей
// справочника взяты пункты его плана: «у кого из клиентов это есть» в Справочнике. Клиенты — только
// по активным связям (как getClients в therapy-relations.service.ts).
@Injectable()
export class ConceptIndexService {
  constructor(private readonly prisma: PrismaService) {}

  async index(therapistId: bigint): Promise<ConceptIndexEntry[]> {
    const relations = await this.prisma.therapyRelation.findMany({
      where: { therapistId, status: 'active' },
      select: { clientId: true, urlCode: true },
    });
    const codeOf = new Map(
      relations.flatMap((r) =>
        r.clientId === null ? [] : [[String(r.clientId), r.urlCode] as const],
      ),
    );
    const clientIds = [...codeOf.keys()].map(BigInt);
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
          urlCode: codeOf.get(key) ?? '',
          modeIds: [],
          schemaIds: [],
          concernIds: [],
          planSources: [],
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
    const seen = new Set<string>();
    for (const item of plan) {
      const one = {
        sourceAddress: item.sourceAddress,
        source: planSource(item),
      };
      const key = `${item.clientId} ${JSON.stringify(one)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      entry(item.clientId).planSources.push(one);
    }
    return [...byClient.values()];
  }

  titles(therapistId: bigint): Promise<CaseworkTitle[]> {
    return caseworkTitles(this.prisma, therapistId);
  }
}
