import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { caseworkTitles, type CaseworkTitle } from './casework-titles';
import { decryptConceptFields } from './concept-store';

export interface ConceptIndexEntry {
  clientId: string;
  modeIds: string[];
  schemaIds: string[];
  concernIds: string[];
}

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

// Какие режимы, схемы и запросы случая отмечены у каждого клиента терапевта: «у кого из
// клиентов это есть» в Справочнике. Клиенты — только по активным связям
// (как getClients в therapy-relations.service.ts).
@Injectable()
export class ConceptIndexService {
  constructor(private readonly prisma: PrismaService) {}

  async index(therapistId: bigint): Promise<ConceptIndexEntry[]> {
    const relations = await this.prisma.therapyRelation.findMany({
      where: { therapistId, status: 'active' },
      select: { clientId: true },
    });
    if (!relations.length) return [];
    const rows = await this.prisma.clientConceptualization.findMany({
      where: {
        therapistId,
        clientId: {
          in: relations.flatMap((r) =>
            r.clientId === null ? [] : [r.clientId],
          ),
        },
      },
      select: {
        clientId: true,
        modeIds: true,
        schemaIds: true,
        concernIds: true,
      },
    });
    const result: ConceptIndexEntry[] = [];
    for (const row of rows) {
      const f = decryptConceptFields(row);
      const modeIds = strings(f.modeIds);
      const schemaIds = strings(f.schemaIds);
      const concernIds = strings(f.concernIds);
      if (modeIds.length || schemaIds.length || concernIds.length)
        result.push({
          clientId: String(row.clientId),
          modeIds,
          schemaIds,
          concernIds,
        });
    }
    return result;
  }

  titles(therapistId: bigint): Promise<CaseworkTitle[]> {
    return caseworkTitles(this.prisma, therapistId);
  }
}
