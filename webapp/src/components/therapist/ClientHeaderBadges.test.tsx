// @vitest-environment jsdom
// Шапка клиента: «в приложении / активность / срок / серия» — одна строка текста,
// «офлайн» — тихий текст; встреча — eyebrow над именем (ClientHeader), здесь её нет.
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { ClientHeaderBadges } from './ClientHeaderBadges';
import { todayCalendarDate } from '../../../../shared/src/utils/calendarDate';
import type { TherapyClientSummary } from '../../api';

afterEach(() => cleanup());

const client = (over: Record<string, unknown> = {}) =>
  ({ telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна', streak: 0, lastActiveDate: null, therapyStartDate: null, nextSession: null, ...over }) as unknown as TherapyClientSummary;
const meta = (c: HTMLElement) => c.querySelector('.tk-meta')?.textContent ?? null;

describe('ClientHeaderBadges', () => {
  it('в приложении + активность сегодня + серия — одной строкой через « · », не плашками', () => {
    const { container } = render(
      <ClientHeaderBadges client={client({ daysSinceActive: 0, streak: 12 })} />,
    );
    expect(meta(container)).toBe('в приложении · активность сегодня · 12 дн. подряд');
    expect(container.querySelector('.ds-badge')).toBeNull();
  });

  it('«активность сегодня» — по календарю клиента (daysSinceActive), не по дню терапевта (№25)', () => {
    // У клиента в другой зоне уже завтра: lastActiveDate совпадает с «сегодня» терапевта,
    // но сервер посчитал в зоне клиента — вчера. Строка не врёт про «сегодня».
    const { container } = render(
      <ClientHeaderBadges client={client({ lastActiveDate: todayCalendarDate(), daysSinceActive: 1 })} />,
    );
    expect(meta(container)).toBe('в приложении');
  });

  it('пустые части пропускаются: без активности, серии и срока остаётся «в приложении»', () => {
    const { container } = render(<ClientHeaderBadges client={client()} />);
    expect(meta(container)).toBe('в приложении');
  });

  it('срок терапии идёт в строке перед серией', () => {
    const { container } = render(
      <ClientHeaderBadges client={client({ therapyStartDate: '2020-01-15', streak: 3 })} />,
    );
    expect(meta(container)).toMatch(/^в приложении · в работе .+ · 3 дн\. подряд$/);
  });

  it('офлайн — тихий текст со знаком продукта без плашки (ревью r1), «в приложении» нет', () => {
    const { container, getByText } = render(
      <ClientHeaderBadges client={client({ telegramId: -5, urlCode: 'nnnnnnnf', offline: true, streak: 2 })} />,
    );
    const off = getByText('офлайн');
    expect(off.className).toBe('tk-offline');
    expect(off.querySelector('[data-brand-mark]')).not.toBeNull();
    expect(container.querySelector('.ds-badge')).toBeNull();
    expect(meta(container)).toBe('2 дн. подряд');
  });

  it('офлайн без данных — строки нет совсем', () => {
    const { container } = render(<ClientHeaderBadges client={client({ telegramId: -5, urlCode: 'nnnnnnnf', offline: true })} />);
    expect(meta(container)).toBeNull();
  });

  it('дни встреч идут после статуса и перед сроком терапии; у офлайна — после «офлайн ·»', () => {
    const online = render(<ClientHeaderBadges client={client({ meetingDays: [2, 5], therapyStartDate: '2020-01-15', streak: 3 })} />);
    expect(meta(online.container)).toMatch(/^в приложении · по вт и пт · в работе .+ · 3 дн\. подряд$/);
    cleanup();
    const off = render(<ClientHeaderBadges client={client({ telegramId: -5, urlCode: 'nnnnnnnf', offline: true, meetingDays: [6] })} />);
    expect(meta(off.container)).toBe('по субботам');
  });
});
