// @vitest-environment jsdom
// «Уведомления» в настройках сайта. QA 2026-11 (З5): у веб-клиента без
// Telegram «Итоги дня» и «Напоминание» были включены, рядом — время и
// частота, а очередь снимала каждое уведомление как «доставить некому».
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { NotificationsSection } from './NotificationsSection';
import type { UserSettings } from '../../api';

afterEach(cleanup);

const settings = (over: Partial<UserSettings> = {}): UserSettings => ({
  notifyEnabled: true,
  notifyLocalHour: 21,
  notifyTimezone: 'Europe/Moscow',
  notifyReminderEnabled: true,
  pairCardDismissed: false,
  mySchemaIds: [],
  myModeIds: [],
  therapistShareCards: true,
  therapistShareProfile: true,
  ...over,
});

function renderSection(s: UserSettings, leaveTo = vi.fn(), patch = vi.fn()) {
  render(
    <NotificationsSection settings={s} tzLabel="Москва" patch={patch} openSubView={vi.fn()} leaveTo={leaveTo}
      reloadSettings={vi.fn()} />,
  );
  return leaveTo;
}

const switchOf = (name: string) => screen.getByRole('switch', { name });

describe('NotificationsSection (сайт)', () => {
  it('каналу некуда прийти — без тумблеров и времени; причина и путь в «Аккаунт»', () => {
    const leaveTo = renderSection(settings({ notifyReachable: false }));
    // jsdom — браузер без веб-пушей: остаётся Telegram и совет открыть сайт в Chrome/Safari.
    expect(screen.getByRole('note').textContent).toMatch(/^Этот браузер не присылает уведомления\. Открой сайт в Chrome или Safari/);
    expect(screen.getByText('Пока не приходят')).toBeTruthy();
    expect(screen.queryByText('Итоги дня')).toBeNull();
    expect(screen.queryByText('Напоминания')).toBeNull();
    expect(screen.queryByText('Время')).toBeNull();
    fireEvent.click(screen.getByText('Привязать Telegram'));
    expect(leaveTo).toHaveBeenCalledWith('/account');
  });

  it('Telegram есть — тумблеры и настройки времени на месте', () => {
    renderSection(settings({ notifyReachable: true }));
    expect(screen.getByText(/^Приходят через Telegram — @/)).toBeTruthy();
    expect(screen.getByText('Итоги дня')).toBeTruthy();
    expect(screen.getByText('Время')).toBeTruthy();
    expect(screen.queryByRole('note')).toBeNull();
  });

  // R2 (аудит 2026-11, решение Р1): «Итоги дня» висели на notifyEnabled и
  // выключали напоминания. Теперь у каждого тумблера свой флаг.
  describe('два тумблера: «Напоминания» и «Итоги дня»', () => {
    it('«Итоги дня» — свой флаг: выключение шлёт notifySummaryEnabled и не трогает напоминания', () => {
      const patch = vi.fn();
      renderSection(settings(), vi.fn(), patch);
      expect(switchOf('Итоги дня').getAttribute('aria-checked')).toBe('true');
      fireEvent.click(switchOf('Итоги дня'));
      expect(patch).toHaveBeenCalledWith({ notifySummaryEnabled: false });
    });

    it('«Напоминания» выключаются через notifyEnabled, итоги остаются', () => {
      const patch = vi.fn();
      renderSection(settings({ notifySummaryEnabled: true }), vi.fn(), patch);
      fireEvent.click(switchOf('Напоминания'));
      expect(patch).toHaveBeenCalledWith({ notifyEnabled: false });
    });

    it('напоминание выключено отдельно (старый тумблер) — «Напоминания» видны выключенными, включение поднимает оба флага', () => {
      const patch = vi.fn();
      renderSection(settings({ notifyReminderEnabled: false }), vi.fn(), patch);
      expect(switchOf('Напоминания').getAttribute('aria-checked')).toBe('false');
      fireEvent.click(switchOf('Напоминания'));
      expect(patch).toHaveBeenCalledWith({ notifyEnabled: true, notifyReminderEnabled: true });
    });

    it('включены только итоги — время и пояс на месте: сводка приходит в выбранный час', () => {
      renderSection(settings({ notifyEnabled: false, notifySummaryEnabled: true }));
      expect(switchOf('Напоминания').getAttribute('aria-checked')).toBe('false');
      expect(screen.getByText('Время')).toBeTruthy();
    });

    it('«Повторы недели» — свой флаг; при выключенных напоминаниях тумблера нет', () => {
      const patch = vi.fn();
      renderSection(settings(), vi.fn(), patch);
      expect(switchOf('Повторы недели').getAttribute('aria-checked')).toBe('true');
      fireEvent.click(switchOf('Повторы недели'));
      expect(patch).toHaveBeenCalledWith({ notifyWeeklyRepeatEnabled: false });
      cleanup();
      renderSection(settings({ notifyEnabled: false }));
      expect(screen.queryByRole('switch', { name: 'Повторы недели' })).toBeNull();
    });

    it('оба выключены — время и частота скрыты, пояс остаётся', () => {
      renderSection(settings({ notifyEnabled: false, notifySummaryEnabled: false }));
      expect(screen.queryByText('Время')).toBeNull();
      expect(screen.getByText('Часовой пояс')).toBeTruthy();
    });
  });

  // Пояс считает и «сегодня» заданий (TherapyTasksService.getTasks → notifyTimezone), поэтому строка
  // живёт вне ветки «уведомления включены»: у веб-клиента без канала её не было вовсе.
  describe('«Часовой пояс» — вне условной ветки уведомлений', () => {
    it.each([
      ['канала нет', settings({ notifyReachable: false })],
      ['уведомления выключены', settings({ notifyEnabled: false, notifySummaryEnabled: false })],
      ['уведомления включены', settings({ notifyReachable: true })],
    ])('%s — строка с поясом видна ровно одна и открывает выбор', (_label, s) => {
      const openSubView = vi.fn();
      render(<NotificationsSection settings={s} tzLabel="Москва" patch={vi.fn()} openSubView={openSubView}
        leaveTo={vi.fn()} reloadSettings={vi.fn()} />);
      expect(screen.getAllByText('Часовой пояс')).toHaveLength(1);
      expect(screen.getByText('Москва')).toBeTruthy();
      fireEvent.click(screen.getByText('Часовой пояс'));
      expect(openSubView).toHaveBeenCalledWith('tz');
    });
  });

  // Реклама — только с отдельного согласия (38-ФЗ ст.18): по умолчанию выключено.
  describe('«Рекламные сообщения»', () => {
    it('по умолчанию выключено; включение шлёт adsConsent: true', () => {
      const patch = vi.fn();
      renderSection(settings({ telegramLinked: true }), vi.fn(), patch);
      expect(switchOf('Рекламные сообщения').getAttribute('aria-checked')).toBe('false');
      fireEvent.click(switchOf('Рекламные сообщения'));
      expect(patch).toHaveBeenCalledWith({ adsConsent: true });
    });

    it('согласие дано — отзыв одним нажатием', () => {
      const patch = vi.fn();
      renderSection(settings({ telegramLinked: true, adsConsent: true }), vi.fn(), patch);
      fireEvent.click(switchOf('Рекламные сообщения'));
      expect(patch).toHaveBeenCalledWith({ adsConsent: false });
    });

    it('без Telegram тумблера нет: рассылка идёт только туда', () => {
      renderSection(settings({ telegramLinked: false }));
      expect(screen.queryByText('Рекламные сообщения')).toBeNull();
    });

    it('Telegram отвязан, а согласие осталось — отозвать всё равно можно', () => {
      const patch = vi.fn();
      renderSection(settings({ telegramLinked: false, adsConsent: true }), vi.fn(), patch);
      fireEvent.click(switchOf('Рекламные сообщения'));
      expect(patch).toHaveBeenCalledWith({ adsConsent: false });
    });
  });
});
