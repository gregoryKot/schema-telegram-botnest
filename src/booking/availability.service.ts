import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateRuleDto } from './booking-admin.dto';
import { convertRuleWindow } from './rule-timezone';
import { SCHEDULE_TZ_KEY, resolveScheduleTimezone } from './schedule-timezone';

/** CRUD for therapist availability rules. Admin-only endpoints. */
@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    return this.prisma.availabilityRule.findMany({
      orderBy: [{ dayOfWeek: 'asc' }, { startHour: 'asc' }],
    });
  }

  getTimezone(): Promise<string> {
    return resolveScheduleTimezone(this.prisma);
  }

  /**
   * Смена пояса расписания: каждое правило переводится в новый пояс с
   * сохранением реального момента приёма (convertRuleWindow), вместе с
   * настройкой — одной транзакцией. Брони и SlotOverride хранятся в UTC.
   */
  async setTimezone(timezone: string, now: Date = new Date()) {
    await this.prisma.$transaction(async (tx) => {
      const current = await resolveScheduleTimezone(tx);
      const rules = await tx.availabilityRule.findMany({
        orderBy: { id: 'asc' },
      });
      for (const rule of rules) {
        const from = rule.timezone || current;
        const [first, ...rest] = convertRuleWindow(rule, from, timezone, now);
        await tx.availabilityRule.update({
          where: { id: rule.id },
          data: { ...first, timezone },
        });
        for (const part of rest) {
          const { sessionDuration, bufferMin, isActive } = rule;
          await tx.availabilityRule.create({
            data: { sessionDuration, bufferMin, isActive, ...part, timezone },
          });
        }
      }
      await tx.bookingSetting.upsert({
        where: { key: SCHEDULE_TZ_KEY },
        create: { key: SCHEDULE_TZ_KEY, value: timezone },
        update: { value: timezone },
      });
    });
    return { timezone, rules: await this.list() };
  }

  async create(dto: CreateRuleDto) {
    const timezone = dto.timezone ?? (await this.getTimezone());
    return this.prisma.availabilityRule.create({
      data: {
        dayOfWeek: dto.dayOfWeek,
        startHour: dto.startHour,
        startMinute: dto.startMinute ?? 0,
        endHour: dto.endHour,
        endMinute: dto.endMinute ?? 0,
        sessionDuration: dto.sessionDuration ?? 50,
        bufferMin: dto.bufferMin ?? 10,
        timezone,
      },
    });
  }

  async setActive(id: number, isActive: boolean) {
    const rule = await this.prisma.availabilityRule.findUnique({
      where: { id },
    });
    if (!rule) throw new NotFoundException('Rule not found');
    return this.prisma.availabilityRule.update({
      where: { id },
      data: { isActive },
    });
  }

  async remove(id: number) {
    const rule = await this.prisma.availabilityRule.findUnique({
      where: { id },
    });
    if (!rule) throw new NotFoundException('Rule not found');
    await this.prisma.availabilityRule.delete({ where: { id } });
    return { ok: true };
  }
}
