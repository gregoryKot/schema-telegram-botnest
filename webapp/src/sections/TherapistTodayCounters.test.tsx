// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { TherapistTodayCounters } from './TherapistTodayCounters';

const text = (counts: Parameters<typeof TherapistTodayCounters>[0]['counts']) => {
  const { container } = render(<TherapistTodayCounters counts={counts} />);
  return { el: container.querySelector('.tt-counts')!, long: [...container.querySelectorAll('.tt-long')].map((n) => n.textContent) };
};

describe('TherapistTodayCounters', () => {
  it('число и подпись склоняются: 1 сессия, 2 сессии, 5 сессий; 1 требует, 2 требуют внимания', () => {
    expect(text({ sessions: 1, active: 1, total: 3, attention: 1 }).el.textContent).toContain('1 сессия');
    expect(text({ sessions: 2, active: 1, total: 3, attention: 2 }).el.textContent).toContain('2 сессии');
    expect(text({ sessions: 5, active: 1, total: 3, attention: 5 }).el.textContent).toContain('5 сессий');
    expect(text({ sessions: 1, active: 1, total: 3, attention: 1 }).long).toContain('требует внимания');
    expect(text({ sessions: 2, active: 1, total: 3, attention: 2 }).long).toContain('требуют внимания');
  });
  it('нули не выводятся: нет сессий, внимания и клиентов — нет и строки', () => {
    expect(text({ sessions: 0, active: 0, total: 3, attention: 0 }).el.textContent).not.toMatch(/сесси|внимани/);
    const { container } = render(<TherapistTodayCounters counts={{ sessions: 0, active: 0, total: 0, attention: 0 }} />);
    expect(container.querySelector('.tt-counts')).toBeNull();
  });
  it('цвет предупреждения — только у «внимания» больше нуля', () => {
    expect(text({ sessions: 0, active: 0, total: 2, attention: 0 }).el.querySelector('.tt-count-warn')).toBeNull();
    expect(text({ sessions: 0, active: 0, total: 2, attention: 1 }).el.querySelector('.tt-count-warn')).not.toBeNull();
  });
});
