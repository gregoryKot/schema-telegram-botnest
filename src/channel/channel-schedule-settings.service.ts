import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  DEFAULT_SCHEDULE,
  type ChannelScheduleSettings,
} from '../bot/healthy-adult.schedule';

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const MAX_TIMES = 4;

/** Проверка и нормализация: времена по возрастанию, дни по возрастанию. */
export function normalizeSchedule(
  input: ChannelScheduleSettings,
): ChannelScheduleSettings {
  const times = [...new Set(input.times)];
  if (times.length < 1 || times.length > MAX_TIMES)
    throw new BadRequestException('Нужно от 1 до 4 времён');
  if (times.length !== input.times.length)
    throw new BadRequestException('Времена не должны повторяться');
  if (times.some((t) => !TIME_RE.test(t)))
    throw new BadRequestException('Время — в формате ЧЧ:ММ');
  const days = [...new Set(input.days)];
  if (
    days.length === 0 ||
    days.some((d) => !Number.isInteger(d) || d < 1 || d > 7)
  )
    throw new BadRequestException('Нужен хотя бы один день недели (1–7)');
  return {
    paused: input.paused,
    exact: input.exact,
    times: times.sort(),
    days: days.sort((a, b) => a - b),
  };
}

/** Расписание канала из БД (одна строка, id = 1). */
@Injectable()
export class ChannelScheduleSettingsService {
  private readonly logger = new Logger(ChannelScheduleSettingsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Ошибка чтения — лог и дефолт: канал не должен молчать из-за настроек. */
  async get(): Promise<ChannelScheduleSettings> {
    try {
      const row = await this.prisma.channelSchedule.findUnique({
        where: { id: 1 },
      });
      if (!row) return DEFAULT_SCHEDULE;
      return {
        paused: row.paused,
        days: row.days,
        times: row.times,
        exact: row.exact,
      };
    } catch (err) {
      this.logger.error(
        `channel schedule read failed: ${(err as Error)?.message}`,
      );
      // Сбой чтения ≠ пауза: канал не молчит (ТЗ #1963). БД лежит — пост и так не выйдет,
      // lastPostAt/журнал читаются оттуда же.
      return DEFAULT_SCHEDULE;
    }
  }

  async save(input: ChannelScheduleSettings): Promise<ChannelScheduleSettings> {
    const data = normalizeSchedule(input);
    await this.prisma.channelSchedule.upsert({
      where: { id: 1 },
      create: { id: 1, ...data },
      update: data,
    });
    return data;
  }
}
