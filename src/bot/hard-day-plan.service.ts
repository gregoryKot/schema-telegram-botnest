import { Injectable } from '@nestjs/common';
import type { UserHardDayPlan } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { encrypt, decrypt } from '../utils/crypto';

const readPlan = (r: UserHardDayPlan) => ({
  phrase: decrypt(r.phrase) ?? r.phrase,
  actions: r.actions,
  updatedAt: r.updatedAt,
});

// «Мой план на трудный день»: один на человека, правка перезаписывает.
@Injectable()
export class HardDayPlanService {
  constructor(private readonly prisma: PrismaService) {}

  async getPlan(userId: bigint) {
    const row = await this.prisma.userHardDayPlan.findUnique({
      where: { userId },
    });
    return row ? readPlan(row) : null;
  }

  async savePlan(userId: bigint, data: { phrase: string; actions: string[] }) {
    const phrase = encrypt(data.phrase) ?? data.phrase;
    const { actions } = data;
    const row = await this.prisma.userHardDayPlan.upsert({
      where: { userId },
      update: { phrase, actions },
      create: { userId, phrase, actions },
    });
    return readPlan(row);
  }

  /** Идемпотентно: план один, «нет записи» — тоже «убрано». */
  deletePlan(userId: bigint) {
    return this.prisma.userHardDayPlan.deleteMany({ where: { userId } });
  }
}
