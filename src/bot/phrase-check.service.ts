import { Injectable, NotFoundException } from '@nestjs/common';
import type { UserPhraseCheck } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { createOnce } from '../utils/create-once';
import { deleteOwned, requireFound } from '../utils/require-affected';
import { encrypt, decrypt } from '../utils/crypto';
import { isPhraseMarkId, type PhraseMarkId } from './phrase-check.constants';

// Вид записи для клиента — один на GET и на ответ записи (сверка с
// настоящим ключом — encrypted-write-response.spec.ts).
const readPhraseCheck = (r: UserPhraseCheck) => ({
  id: r.id,
  createdAt: r.createdAt,
  inWarmWords: r.inWarmWords,
  phrase: decrypt(r.phrase) ?? r.phrase,
  // Чужие/протухшие id молча отбрасываем: список примет со временем может
  // меняться, а старая запись не должна ронять экран истории.
  marks: (Array.isArray(r.marks) ? (r.marks as unknown[]) : [])
    .filter((m): m is string => typeof m === 'string')
    .filter(isPhraseMarkId),
  rewrite: decrypt(r.rewrite),
});

// «Разобрать фразу». phrase/rewrite шифруются; marks — id примет (перечисление
// не шифруется: /stats показывает, что люди замечают чаще).
@Injectable()
export class PhraseCheckService {
  constructor(private readonly prisma: PrismaService) {}

  async getPhraseChecks(userId: bigint) {
    const rows = await this.prisma.userPhraseCheck.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    return rows.map(readPhraseCheck);
  }

  async getPhraseCheck(userId: bigint, id: number) {
    const where = { id, userId };
    const row = this.prisma.userPhraseCheck.findFirst({ where });
    return readPhraseCheck(await requireFound(row));
  }

  async createPhraseCheck(
    userId: bigint,
    data: {
      phrase: string;
      marks: PhraseMarkId[];
      rewrite?: string;
      inWarmWords?: boolean;
    },
    requestKey?: string,
  ) {
    const marks = [...new Set(data.marks)];
    const row = await createOnce(this.prisma.userPhraseCheck, {
      userId,
      requestKey,
      phrase: encrypt(data.phrase) ?? data.phrase,
      marks,
      rewrite: encrypt(data.rewrite),
      // Без переписанной фразы забирать в «Тёплые слова» нечего.
      inWarmWords: Boolean(data.inWarmWords && data.rewrite?.trim()),
    });
    return readPhraseCheck(row);
  }

  // Правится только rewrite — фраза и приметы критика остаются фактом
  // момента (см. заголовок класса). Ownership — updateMany с userId в WHERE,
  // а не find+update: чужая запись и «не найдено» неотличимы для клиента.
  async updatePhraseCheck(userId: bigint, id: number, rewrite?: string) {
    const result = await this.prisma.userPhraseCheck.updateMany({
      where: { id, userId },
      data: { rewrite: encrypt(rewrite) },
    });
    if (result.count === 0) {
      throw new NotFoundException('Phrase check not found');
    }
    return { id, rewrite: rewrite ?? null };
  }

  async deletePhraseCheck(userId: bigint, id: number) {
    return deleteOwned(this.prisma.userPhraseCheck, id, userId);
  }
}
