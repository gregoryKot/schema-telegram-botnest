import { Injectable } from '@nestjs/common';
import type { UserSelfAnswer } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { createOnce } from '../utils/create-once';
import { deleteOwned } from '../utils/require-affected';
import { encrypt, decrypt } from '../utils/crypto';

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
    const row = await createOnce(this.prisma.userSelfAnswer, {
      userId,
      requestKey,
      modeId: encrypt(data.modeId),
      text: encrypt(data.text) ?? data.text,
    });
    return readAnswer(row);
  }

  deleteSelfAnswer(userId: bigint, id: number) {
    return deleteOwned(this.prisma.userSelfAnswer, id, userId);
  }
}
