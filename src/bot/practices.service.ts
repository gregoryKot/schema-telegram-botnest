import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { createOnce } from '../utils/create-once';
import { encrypt } from '../utils/crypto';
import { checkinPlan, removePlan } from '../notification/missed-plan';
import { readPlan, readPractice } from './encrypted-rows';
import { deletePracticeAndScrubPlans } from './practice-delete';

// Практики (пользовательские заметки-упражнения на потребность) и планы
// (запланированная практика на дату + чек-ин выполнения).
@Injectable()
export class PracticesService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Practices ────────────────────────────────────────────────────────────

  async getPractices(userId: bigint, needId: string) {
    const rows = await this.prisma.userPractice.findMany({
      where: { userId, needId },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(readPractice);
  }

  async addPractice(
    userId: bigint,
    needId: string,
    text: string,
    requestKey?: string,
  ) {
    const row = await createOnce(this.prisma.userPractice, {
      userId,
      requestKey,
      needId,
      text: encrypt(text) ?? text,
    });
    return readPractice(row);
  }

  async deletePractice(userId: bigint, id: number) {
    await deletePracticeAndScrubPlans(this.prisma, userId, id);
  }

  // ─── Plans ────────────────────────────────────────────────────────────────

  async createPlan(
    userId: bigint,
    needId: string,
    practiceText: string,
    scheduledDate: string,
    reminderUtcHour?: number,
    requestKey?: string,
  ) {
    const row = await createOnce(this.prisma.practicePlan, {
      userId,
      requestKey,
      needId,
      practiceText: encrypt(practiceText) ?? practiceText,
      scheduledDate,
      reminderUtcHour,
    });
    return readPlan(row);
  }

  /** Отметка снимает и вопрос «как получилось?» о дне плана (missed-plan.ts). */
  async checkinPlan(userId: bigint, id: number, done: boolean) {
    await checkinPlan(this.prisma, userId, id, done);
  }

  /** Убрать план: удаляет запись и снимает его напоминание и вопрос «как получилось?». */
  async deletePlan(userId: bigint, id: number) {
    await removePlan(this.prisma, userId, id);
  }

  async getPendingPlans(userId: bigint, date: string) {
    const rows = await this.prisma.practicePlan.findMany({
      where: { userId, scheduledDate: { gte: date }, done: null },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(readPlan);
  }

  /** Шаг плана по id — «Мой путь» открывает запись любой давности. */
  async getPlan(userId: bigint, id: number) {
    const where = { id, userId };
    const row = await this.prisma.practicePlan.findFirst({ where });
    if (!row) throw new NotFoundException('Plan not found');
    return readPlan(row);
  }

  async getPlanHistory(userId: bigint, days: number) {
    const since = new Date(Date.now() - days * 86_400_000);
    const sinceStr = since.toISOString().split('T')[0];
    const rows = await this.prisma.practicePlan.findMany({
      where: { userId, scheduledDate: { gte: sinceStr } },
      orderBy: { scheduledDate: 'desc' },
    });
    return rows.map(readPlan);
  }

  async getMissedPlans(userId: bigint, date: string) {
    const rows = await this.prisma.practicePlan.findMany({
      where: { userId, scheduledDate: date, done: null },
    });
    return rows.map(readPlan);
  }
}
