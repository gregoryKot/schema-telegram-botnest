import { BadRequestException, Logger } from '@nestjs/common';
import {
  ChannelScheduleSettingsService,
  normalizeSchedule,
} from './channel-schedule-settings.service';
import { DEFAULT_SCHEDULE } from '../bot/healthy-adult.schedule';
import type { PrismaService } from '../prisma/prisma.service';

const ok = {
  paused: false,
  exact: true,
  days: [5, 1, 3],
  times: ['18:00', '09:30'],
};

function make(table: Record<string, jest.Mock>) {
  return new ChannelScheduleSettingsService({
    channelSchedule: table,
  } as unknown as PrismaService);
}

describe('normalizeSchedule', () => {
  it('сортирует времена и дни', () => {
    expect(normalizeSchedule(ok)).toEqual({
      paused: false,
      exact: true,
      days: [1, 3, 5],
      times: ['09:30', '18:00'],
    });
  });

  it.each([
    ['пустой список', { ...ok, times: [] }],
    [
      'больше четырёх',
      { ...ok, times: ['01:00', '02:00', '03:00', '04:00', '05:00'] },
    ],
    ['дубли', { ...ok, times: ['09:00', '09:00'] }],
    ['не ЧЧ:ММ', { ...ok, times: ['9:00'] }],
    ['24:00', { ...ok, times: ['24:00'] }],
    ['нет дней', { ...ok, days: [] }],
    ['день 0', { ...ok, days: [0] }],
    ['день 8', { ...ok, days: [8] }],
  ])('%s — 400', (_n, input) => {
    expect(() => normalizeSchedule(input)).toThrow(BadRequestException);
  });
});

describe('ChannelScheduleSettingsService', () => {
  afterEach(() => jest.restoreAllMocks());

  it('сохранил → прочитал: upsert нормализованного, get отдаёт то же', async () => {
    let stored: Record<string, unknown> | null = null;
    const svc = make({
      upsert: jest.fn(async ({ create }) => (stored = create)),
      findUnique: jest.fn(async () => stored),
    });
    await svc.save(ok);
    expect(await svc.get()).toEqual({
      paused: false,
      exact: true,
      days: [1, 3, 5],
      times: ['09:30', '18:00'],
    });
  });

  it('нет строки — дефолт', async () => {
    const svc = make({ findUnique: jest.fn().mockResolvedValue(null) });
    expect(await svc.get()).toEqual(DEFAULT_SCHEDULE);
  });

  it('ошибка чтения — logger.error и дефолт', async () => {
    const err = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    const svc = make({
      findUnique: jest.fn().mockRejectedValue(new Error('db')),
    });
    expect(await svc.get()).toEqual(DEFAULT_SCHEDULE);
    expect(err).toHaveBeenCalled();
  });

  it('невалидное не пишется', async () => {
    const upsert = jest.fn();
    await expect(make({ upsert }).save({ ...ok, days: [] })).rejects.toThrow(
      BadRequestException,
    );
    expect(upsert).not.toHaveBeenCalled();
  });
});
