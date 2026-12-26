// «Полная концептуализация» пары терапевт–клиент: своя таблица FullConcept,
// весь документ — один шифротекст. PUT заменяет присланные главы целиком,
// остальные берутся из сохранённого. ClientConceptualization не трогается.
import { BadRequestException, Injectable } from '@nestjs/common';
import type { FullConcept } from '@prisma/client';
import {
  parseFullConceptPatch,
  readFullConcept,
} from '../../shared/src/therapy/fullConcept/model';
import type { FullConceptView } from '../../shared/src/therapy/fullConcept/api';
import { PrismaService } from '../prisma/prisma.service';
import { inSerializableTx } from '../prisma/serializable-retry';
import {
  decryptRecord,
  encryptRecord,
  unreadableFields,
} from '../utils/crypto';
import { guardOverwrite } from '../utils/crypto-record';
import type { ConceptKey } from './concept-access';
import { conceptStale } from './concept-save';
import { FULL_CONCEPT_SCHEMA as SCHEMA } from './full-concept.fold';
import { TherapyRelationsService } from './therapy-relations.service';

function view(row: FullConcept | null): FullConceptView {
  if (!row) return { data: {}, version: null, unreadable: false };
  const dec = decryptRecord({ data: row.data }, SCHEMA);
  return {
    data: readFullConcept(dec.data),
    version: row.updatedAt.toISOString(),
    unreadable: unreadableFields(dec).length > 0,
  };
}

/** Документ пришёл с другой версии строки (или строка появилась/пропала) — 409. */
function assertFresh(row: FullConcept | null, base: string | null): void {
  const expected = base === null ? null : Date.parse(base);
  if ((row ? row.updatedAt.getTime() : null) !== expected) throw conceptStale();
}

@Injectable()
export class FullConceptService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly relations: TherapyRelationsService,
  ) {}

  async get(key: ConceptKey): Promise<FullConceptView> {
    await this.relations.assertHasClient(key.therapistId, key.clientId);
    return view(
      await this.prisma.fullConcept.findUnique({
        where: { therapistId_clientId: key },
      }),
    );
  }

  async save(
    key: ConceptKey,
    baseVersion: string | null,
    body: unknown,
  ): Promise<FullConceptView> {
    await this.relations.assertHasClient(key.therapistId, key.clientId);
    const parsed = parseFullConceptPatch(body);
    if (!parsed.ok) throw new BadRequestException(parsed.path);
    return inSerializableTx(
      this.prisma,
      async (tx) => {
        const where = { therapistId_clientId: key };
        const row = await tx.fullConcept.findUnique({ where });
        assertFresh(row, baseVersion);
        let stored: object = {};
        if (row) {
          guardOverwrite(
            { data: row.data },
            SCHEMA,
            { data: true },
            `fullConcept#${row.id}.data`,
          );
          stored = decryptRecord({ data: row.data }, SCHEMA).data as object;
        }
        const data = encryptRecord(
          { data: { ...stored, ...parsed.patch } as unknown },
          SCHEMA,
        ).data as string;
        return view(
          await tx.fullConcept.upsert({
            where,
            create: { ...key, data },
            update: { data },
          }),
        );
      },
      conceptStale,
    );
  }
}
