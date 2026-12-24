import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TherapyRelationsService } from './therapy-relations.service';
import { appendToConcept } from './concept-append';
import { removeFromConcept } from './concept-remove';
import { saveConceptNeeds } from './concept-needs';
import { findSharedConcept, setConceptShared } from './concept-share';

type Key = Parameters<typeof appendToConcept>[1];

// Доступ к данным ручек концептуализации; роль и ключ пары проверяет контроллер.
@Injectable()
export class ConceptCaseworkService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly relations: TherapyRelationsService,
  ) {}

  private get deps() {
    return { prisma: this.prisma, relations: this.relations };
  }

  append(key: Key, body: Parameters<typeof appendToConcept>[2]) {
    return appendToConcept(this.deps, key, body);
  }

  remove(key: Key, body: Parameters<typeof removeFromConcept>[2]) {
    return removeFromConcept(this.deps, key, body);
  }

  saveNeeds(key: Key, links: Parameters<typeof saveConceptNeeds>[2]) {
    return saveConceptNeeds(this.deps, key, links);
  }

  findShared(clientId: bigint) {
    return findSharedConcept(this.prisma, clientId);
  }

  setShared(key: Key, shared: boolean) {
    return setConceptShared(this.deps, key, shared);
  }
}
