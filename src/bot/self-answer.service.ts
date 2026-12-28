import { Injectable } from '@nestjs/common';
import type { UserSelfAnswer } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { createOnce } from '../utils/create-once';
import { deleteOwned } from '../utils/require-affected';
import { encrypt, decrypt } from '../utils/crypto';
import { localDate } from '../utils/tz';
import { userTimezone } from './user-tz';

const readAnswer = (r: UserSelfAnswer) => ({
  id: r.id,
  createdAt: r.createdAt,
  modeId: decrypt(r.modeId) ?? '',
  text: decrypt(r.text) ?? r.text,
});

// «Ответить себе»: свои слова вне разбора и карточки режима — ничего в них не затирает.
@Injectable()
export class SelfAnswerService {
  constructor(private readonly prisma: PrismaService) {}

  async getSelfAnswers(userId: bigint) {
    const rows = await this.prisma.userSelfAnswer.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    return rows.map(readAnswer);
  }

  async createSelfAnswer(
    userId: bigint,
    data: { text: string; modeId?: string },
    requestKey?: string,
  ) {
    // Та же фраза той же части за день уже сказана: повтор не растит счётчик пути.
    const said = await this.saidToday(userId, data);
    if (said) return said;
    const row = await createOnce(this.prisma.userSelfAnswer, {
      userId,
      requestKey,
      modeId: encrypt(data.modeId),
      text: encrypt(data.text) ?? data.text,
    });
    return readAnswer(row);
  }

  private async saidToday(
    userId: bigint,
    data: { text: string; modeId?: string },
  ) {
    // Двое суток с запасом накрывают «сегодня» в любом поясе.
    const rows = await this.prisma.userSelfAnswer.findMany({
      where: { userId, createdAt: { gte: new Date(Date.now() - 172_800_000) } },
    });
    if (rows.length === 0) return undefined;
    const tz = await userTimezone(this.prisma, userId);
    const today = localDate(tz);
    return rows
      .map(readAnswer)
      .find(
        (r) =>
          r.text === data.text &&
          r.modeId === (data.modeId ?? '') &&
          localDate(tz, r.createdAt) === today,
      );
  }

  deleteSelfAnswer(userId: bigint, id: number) {
    return deleteOwned(this.prisma.userSelfAnswer, id, userId);
  }
}
