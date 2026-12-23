// Поведенческие тесты админ-эндпоинтов «Здорового Взрослого»: каждый метод
// дёргает правильный сервис с правильными аргументами. Защита ключом —
// booking/admin-key.guard.spec.ts.
import {
  ADMIN_HOLDER,
  HealthyAdultAdminController,
} from './healthy-adult-admin.controller';
import type { HealthyAdultService } from '../bot/healthy-adult.service';
import type { ChannelPublisherService } from '../channel/channel-publisher.service';
import { DEFAULT_SCHEDULE } from '../bot/healthy-adult.schedule';
import { OneAtATime } from '../channel/one-at-a-time';
import { SCHEDULE_HOLDER } from '../channel/channel-schedule.service';

function makePhrases() {
  return {
    list: jest
      .fn()
      .mockResolvedValue([{ id: 1, text: 'x', enabled: true, sortOrder: 0 }]),
    create: jest
      .fn()
      .mockResolvedValue({ id: 2, text: 'new', enabled: true, sortOrder: 1 }),
    update: jest
      .fn()
      .mockResolvedValue({ id: 1, text: 'upd', enabled: false, sortOrder: 0 }),
    remove: jest.fn().mockResolvedValue({ ok: true }),
    importMany: jest.fn().mockResolvedValue({
      created: 2,
      report: { accepted: ['фраза1', 'фраза2'], rejected: [] },
    }),
    poolStatus: jest
      .fn()
      .mockResolvedValue({ enabled: 5, unused: 3, daysLeft: 1 }),
  } as unknown as HealthyAdultService;
}

function makeChannel() {
  return {
    publish: jest.fn().mockResolvedValue({ ok: true, message: 'posted' }),
    inFlight: new OneAtATime(),
  } as unknown as ChannelPublisherService;
}

function makeController(opts: { phrases?: any; channel?: any } = {}) {
  const phrases = opts.phrases ?? makePhrases();
  const channel = opts.channel ?? makeChannel();
  const schedule = {
    get: jest.fn().mockResolvedValue(DEFAULT_SCHEDULE),
    save: jest.fn(async (x) => x),
  };
  const controller = new HealthyAdultAdminController(
    phrases,
    channel,
    schedule as any,
  );
  return { controller, phrases, channel, schedule };
}

describe('HealthyAdultAdminController — действия делегируют в сервисы', () => {
  it('list отдаёт фразы сервиса', async () => {
    const { controller, phrases } = makeController();
    await expect(controller.list()).resolves.toBeDefined();
    expect(phrases.list).toHaveBeenCalled();
  });

  it('create передаёт текст из DTO', async () => {
    const { controller, phrases } = makeController();
    const res = await controller.create({ text: 'новая фраза' });
    expect(phrases.create).toHaveBeenCalledWith('новая фраза');
    expect(res).toEqual(expect.objectContaining({ id: 2, text: 'new' }));
  });

  it('update передаёт id (через ParseIntPipe в реальном рантайме) и патч', async () => {
    const { controller, phrases } = makeController();
    await controller.update(1, { enabled: false });
    expect(phrases.update).toHaveBeenCalledWith(1, { enabled: false });
  });

  it('remove передаёт id', async () => {
    const { controller, phrases } = makeController();
    const res = await controller.remove(1);
    expect(phrases.remove).toHaveBeenCalledWith(1);
    expect(res).toEqual({ ok: true });
  });

  it('testPost публикует по площадкам (publisher.publish)', async () => {
    const { controller, channel } = makeController();
    const res = await controller.testPost();
    expect(channel.publish).toHaveBeenCalledTimes(1);
    expect(res).toEqual(expect.objectContaining({ ok: true }));
  });

  it('import передаёт текст в importMany и форматирует отчёт', async () => {
    const { controller, phrases } = makeController();
    const res = await controller.import({ text: 'фраза1\nфраза2' });
    expect(phrases.importMany).toHaveBeenCalledWith('фраза1\nфраза2');
    expect(res).toEqual(
      expect.objectContaining({
        created: 2,
        message: expect.any(String),
      }),
    );
  });

  it('poolStatus возвращает остаток пула из сервиса', async () => {
    const { controller } = makeController();
    const res = await controller.poolStatus();
    expect(res).toEqual({ enabled: 5, unused: 3, daysLeft: 1 });
  });
});

// Хвост R7 (аудит 2026-11): кнопка «Опубликовать» шла мимо общего флага
// «публикация в полёте» — во время тика расписания давала второй пост.
describe('HealthyAdultAdminController — testPost и флаг «в полёте»', () => {
  it('флаг держит тик расписания — пост не уходит, ответ называет, чем занято', async () => {
    const { controller, channel } = makeController();
    const release = channel.inFlight.claim(SCHEDULE_HOLDER);

    const res = await controller.testPost();

    expect(channel.publish).not.toHaveBeenCalled();
    expect(res.ok).toBe(false);
    expect(res.posted).toBe(false);
    expect(res.message).toContain(`Сейчас выходит ${SCHEDULE_HOLDER}`);
    expect(channel.inFlight.holder).toBe(SCHEDULE_HOLDER);
    release?.();
  });

  it('пока кнопка публикует, флаг у неё: тик и /zv видят «занято»', async () => {
    const channel = makeChannel();
    let holderDuring: string | null = 'не вызывался';
    (channel.publish as jest.Mock).mockImplementation(async () => {
      holderDuring = channel.inFlight.holder;
      return { ok: true, posted: true, message: 'posted' };
    });
    const { controller } = makeController({ channel });

    await controller.testPost();

    expect(holderDuring).toBe(ADMIN_HOLDER);
    expect(channel.inFlight.holder).toBeNull();
  });

  it('публикация упала — флаг снят, следующий тик не заблокирован', async () => {
    const channel = makeChannel();
    (channel.publish as jest.Mock).mockRejectedValue(new Error('db down'));
    const { controller } = makeController({ channel });

    await expect(controller.testPost()).rejects.toThrow('db down');
    expect(channel.inFlight.holder).toBeNull();
  });
});

describe('HealthyAdultAdminController — расписание', () => {
  it('GET отдаёт расписание и nextPostAt', async () => {
    const { controller } = makeController();
    const res = await controller.getSchedule();
    expect(res.times).toEqual(DEFAULT_SCHEDULE.times);
    expect(typeof res.nextPostAt).toBe('string');
  });

  it('PUT сохраняет через сервис; пауза — nextPostAt null', async () => {
    const { controller, schedule } = makeController();
    const dto = { ...DEFAULT_SCHEDULE, paused: true };
    const res = await controller.putSchedule(dto);
    expect(schedule.save).toHaveBeenCalledWith(dto);
    expect(res.nextPostAt).toBeNull();
  });
});
