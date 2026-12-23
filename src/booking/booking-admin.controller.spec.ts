// BookingAdminController: запрос корректно делегирует нужному сервису с нужными
// аргументами. Защита ключом — admin-key.guard.spec.ts.
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { SessionType } from '@prisma/client';
import { BookingAdminController } from './booking-admin.controller';
import { calDavHealth } from './caldav-health';
import { calendarOver } from '../test-support/calendar-busy-fakes';

function makeController(configOverrides: Record<string, string> = {}) {
  const booking = {
    confirm: jest.fn(),
    list: jest.fn(),
    getById: jest.fn(),
    cancel: jest.fn(),
  };
  const availability = {
    list: jest.fn(),
    create: jest.fn(),
    setActive: jest.fn(),
    remove: jest.fn(),
    getTimezone: jest.fn(),
    setTimezone: jest.fn(),
  };
  const robokassa = { enabled: true };
  const meeting = {
    status: { zoom: false, zoomVars: {}, staticUrl: false },
  };
  const calDav = {
    enabled: false,
    getBusyTimes: jest.fn(),
    debugCalendars: jest.fn(),
  };
  const pricing = { getOptions: jest.fn(), setPrice: jest.fn() };
  const subs = { getOptions: jest.fn(), setPrice: jest.fn() };
  const config = { get: (k: string) => configOverrides[k] };
  const controller = new BookingAdminController(
    booking as any,
    availability as any,
    robokassa as any,
    meeting as any,
    calendarOver(calDav),
    pricing as any,
    subs as any,
    config as any,
  );
  return {
    controller,
    booking,
    availability,
    robokassa,
    meeting,
    calDav,
    pricing,
    subs,
  };
}

describe('BookingAdminController.cancel (security#22)', () => {
  it('отменяет по id токеном брони и БЕЗ cutoff 24 ч', async () => {
    const { controller, booking } = makeController();
    booking.getById.mockResolvedValue({ id: 7, cancelToken: 'tok-7' });
    booking.cancel.mockResolvedValue({ ok: true });
    await expect(controller.cancel(7)).resolves.toEqual({
      ok: true,
    });
    expect(booking.getById).toHaveBeenCalledWith(7);
    expect(booking.cancel).toHaveBeenCalledWith('tok-7', false);
  });

  it('несуществующая бронь: ошибка getById уходит наружу, cancel не зовётся', async () => {
    const { controller, booking } = makeController();
    booking.getById.mockRejectedValue(
      new NotFoundException('Booking not found'),
    );
    await expect(controller.cancel(99)).rejects.toThrow(NotFoundException);
    expect(booking.cancel).not.toHaveBeenCalled();
  });
});

describe('BookingAdminController — прайсы', () => {
  it('prices делегирует PricingService.getOptions', async () => {
    const { controller, pricing } = makeController();
    const options = [{ type: SessionType.INTRO_15, price: 0 }];
    pricing.getOptions.mockResolvedValue(options);
    await expect(controller.prices()).resolves.toBe(options);
  });

  it('setPrice передаёт type и amount как число в PricingService.setPrice (рубли — валюта не задана)', async () => {
    const { controller, pricing } = makeController();
    const result = await controller.setPrice({
      type: SessionType.SESSION_50,
      amount: '3500' as any,
    });
    expect(pricing.setPrice).toHaveBeenCalledWith(
      SessionType.SESSION_50,
      3500,
      undefined,
    );
    expect(result).toEqual({ ok: true });
  });

  it('setPrice передаёт валюту из тела в PricingService.setPrice', async () => {
    const { controller, pricing } = makeController();
    await controller.setPrice({
      type: SessionType.SESSION_50,
      amount: 200,
      currency: 'ILS',
    });
    expect(pricing.setPrice).toHaveBeenCalledWith(
      SessionType.SESSION_50,
      200,
      'ILS',
    );
  });
});

describe('BookingAdminController — sub-prices', () => {
  it('subPrices делегирует SubscriptionService.getOptions', async () => {
    const { controller, subs } = makeController();
    const options = [{ period: 'month', price: 500 }];
    subs.getOptions.mockResolvedValue(options);
    await expect(controller.subPrices()).resolves.toBe(options);
  });

  it('setSubPrice приводит период к "month", если пришло что-то не "year"', async () => {
    const { controller, subs } = makeController();
    await controller.setSubPrice({ period: 'bogus' as any, amount: 500 });
    expect(subs.setPrice).toHaveBeenCalledWith('month', 500);
  });

  it('setSubPrice сохраняет "year", когда период явно "year"', async () => {
    const { controller, subs } = makeController();
    await controller.setSubPrice({ period: 'year', amount: 5000 });
    expect(subs.setPrice).toHaveBeenCalledWith('year', 5000);
  });
});

describe('BookingAdminController.status', () => {
  it('CalDAV выключен — calendarBusyCount/calendarNames не запрашиваются (остаются null/[])', async () => {
    const { controller, calDav } = makeController();
    const status = await controller.status();
    expect(calDav.getBusyTimes).not.toHaveBeenCalled();
    expect(status.calendarBusyCount).toBeNull();
    expect(status.calendarNames).toEqual([]);
    expect(status.appleCalendar).toBe(false);
  });

  it('CalDAV включен — запрашивает занятость и список календарей за 14 дней', async () => {
    const { controller, calDav } = makeController();
    calDav.enabled = true;
    calDavHealth.noteSuccess();
    calDav.getBusyTimes.mockResolvedValue([
      { start: new Date(), end: new Date() },
    ]);
    calDav.debugCalendars.mockResolvedValue(['Основной']);

    const status = await controller.status();

    expect(calDav.getBusyTimes).toHaveBeenCalledTimes(1);
    expect(status.calendarBusyCount).toBe(1);
    expect(status.calendarNames).toEqual(['Основной']);
    expect(status.appleCalendar).toBe(true);
    expect(status.calendarReadError).toBeNull();
  });

  // Регресс 2026-09-13: раньше status не сообщал, что чтение календаря
  // падает — «appleCalendar: true» выглядело как «связь есть».
  it('авария чтения открыта — calendarReadError несёт подробность, а не молчит', async () => {
    const { controller, calDav } = makeController();
    calDav.enabled = true;
    calDav.getBusyTimes.mockResolvedValue([]);
    calDav.debugCalendars.mockResolvedValue([]);
    calDavHealth.reset();
    calDavHealth.noteFailure('auth', 'REPORT 403 for https://x/calendars/');

    const status = await controller.status();

    expect(status.appleCalendar).toBe(true);
    expect(status.calendarReadError).toBe(
      'iCloud: REPORT 403 for https://x/calendars/',
    );
    calDavHealth.reset();
  });

  it('отражает конфиг robokassaTest/emailFallback из ConfigService', async () => {
    const { controller } = makeController({
      ROBOKASSA_IS_TEST: 'true',
      POSTBOX_ACCESS_KEY_ID: 'k',
      POSTBOX_SECRET_ACCESS_KEY: 's',
      ADMIN_EMAIL: 'a@b.ru',
    });
    const status = await controller.status();
    expect(status.robokassaTest).toBe(true);
    expect(status.emailFallback).toBe(true);
  });
});

describe('BookingAdminController — брони', () => {
  it('confirm делегирует BookingService.confirm с числовым id', async () => {
    const { controller, booking } = makeController();
    booking.confirm.mockResolvedValue({ ok: true });
    await expect(controller.confirm(7)).resolves.toEqual({
      ok: true,
    });
    expect(booking.confirm).toHaveBeenCalledWith(7);
  });

  it('list с неизвестным filter откатывается на "upcoming"', async () => {
    const { controller, booking } = makeController();
    booking.list.mockResolvedValue([]);
    await controller.list('garbage');
    expect(booking.list).toHaveBeenCalledWith('upcoming');
  });

  it('list с валидным filter передаёт его как есть', async () => {
    const { controller, booking } = makeController();
    booking.list.mockResolvedValue([]);
    await controller.list('cancelled');
    expect(booking.list).toHaveBeenCalledWith('cancelled');
  });
});

describe('BookingAdminController — правила доступности', () => {
  it('listRules/createRule/toggleRule/deleteRule делегируют AvailabilityService', async () => {
    const { controller, availability } = makeController();
    availability.list.mockResolvedValue([{ id: 1 }]);
    availability.create.mockResolvedValue({ id: 2 });
    availability.setActive.mockResolvedValue({ id: 1, isActive: false });
    availability.remove.mockResolvedValue({ ok: true });

    await expect(controller.listRules()).resolves.toEqual([{ id: 1 }]);

    const dto = { dayOfWeek: 1, startHour: 9, endHour: 17 };
    await controller.createRule(dto);
    expect(availability.create).toHaveBeenCalledWith(dto);

    await controller.toggleRule(1, { isActive: false });
    expect(availability.setActive).toHaveBeenCalledWith(1, false);

    await controller.deleteRule(1);
    expect(availability.remove).toHaveBeenCalledWith(1);
  });
});

describe('BookingAdminController — пояс расписания', () => {
  it('get/put делегируют AvailabilityService, неизвестный пояс — 400 без записи', async () => {
    const { controller, availability } = makeController();
    availability.getTimezone.mockResolvedValue('Europe/Moscow');
    availability.setTimezone.mockResolvedValue({
      timezone: 'Asia/Jerusalem',
      rules: [],
    });

    await expect(controller.getScheduleTimezone()).resolves.toEqual({
      timezone: 'Europe/Moscow',
    });
    await controller.setScheduleTimezone({ timezone: 'Asia/Jerusalem' });
    expect(availability.setTimezone).toHaveBeenCalledWith('Asia/Jerusalem');

    await expect(
      controller.setScheduleTimezone({ timezone: 'Mars/Olympus' }),
    ).rejects.toThrow(BadRequestException);
    expect(availability.setTimezone).toHaveBeenCalledTimes(1);
  });
});
