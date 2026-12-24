import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { listFormerClients } from './former-clients';
import { findNotePlanWork } from './note-plan-work';

@Injectable()
export class TherapistRecordsService {
  // Связь и роль проверяет контроллер ДО вызова.
  constructor(private readonly prisma: PrismaService) {}

  formerClients(therapistId: bigint) {
    return listFormerClients(this.prisma, therapistId);
  }

  notePlanWork(therapistId: bigint, clientId: bigint) {
    return findNotePlanWork(this.prisma, therapistId, clientId);
  }
}
