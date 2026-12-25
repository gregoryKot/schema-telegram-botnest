// @vitest-environment jsdom
// Под именем в шапке — только «офлайн»: «в приложении», срок, дни встреч и серия оттуда убраны.
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { ClientHeaderBadges } from './ClientHeaderBadges';
import type { TherapyClientSummary } from '../../api';

afterEach(() => cleanup());

const client = (over: Record<string, unknown> = {}) =>
  ({ telegramId: 7, urlCode: 'aaaaaaah', name: 'Анна', streak: 12, daysSinceActive: 0, meetingDays: [2], therapyStartDate: '2020-01-15', nextSession: null, ...over }) as unknown as TherapyClientSummary;

describe('ClientHeaderBadges', () => {
  it('у клиента с приложением строки под именем нет, что бы ни было в данных', () => {
    const { container } = render(<ClientHeaderBadges client={client()} />);
    expect(container.innerHTML).toBe('');
  });

  it('офлайн — только тихий текст со знаком продукта без плашки', () => {
    const { container, getByText } = render(<ClientHeaderBadges client={client({ telegramId: -5, urlCode: 'nnnnnnnf', offline: true })} />);
    const off = getByText('офлайн');
    expect(off.className).toBe('tk-offline');
    expect(off.querySelector('[data-brand-mark]')).not.toBeNull();
    expect(container.querySelector('.ds-badge')).toBeNull();
    expect(container.textContent).toBe('офлайн');
  });
});
