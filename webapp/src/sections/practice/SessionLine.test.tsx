// @vitest-environment jsdom
// Строка встречи на «Практиках»: склейка «· Терапевт: Имя» и переносы.
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { SessionLine } from './SessionLine';
import { plain } from '../../test-support/plainText';
import { readCss } from '../../styles/cssRules.test-helpers';

afterEach(() => {
  cleanup();
});

describe('SessionLine — встреча', () => {
  const tail = (partnerName: string) => {
    render(<SessionLine banner={{ label: 'завтра', isToday: false, partnerName }} />);
    return screen.getByText(/Терапевт:/).textContent ?? '';
  };

  it('короткое имя: «·» строку не начинает, «Терапевт:» не отрывается от имени; слова те же', () => {
    expect(tail('Ольга Миронова')).toBe('\u00a0· Терапевт:\u00a0Ольга Миронова');
  });

  // Ревью g4 r5: подпись склеивалась целиком (все пробелы неразрывные) — имя из данных терапевта длиной 40+
  // знаков не переносилось и вылезало за край строки встречи на телефоне.
  it('длинное имя переносится: пробелы внутри имени обычные, дефис пользователя тот же', () => {
    const name = 'Александра Константиновна Покровская-Вишневецкая';
    expect(name.length).toBeGreaterThan(40);
    const text = tail(name);
    expect(text).toContain('Терапевт:\u00a0Александра Константиновна Покровская-Вишневецкая');
    expect(text).not.toMatch(/[\u2011\u2060]/);
    expect(plain(text)).toBe(` · Терапевт: ${name}`);
  });

  // Ревью g4 r6: после r5 короткое имя на 360–390 рвалось пополам — «…· Терапевт: Ольга / Миронова», фамилия одна во
  // второй строке. text-wrap: pretty у строки встречи уводит «Терапевт: Ольга Миронова» вниз целиком; длинное имя
  // переносится как прежде (пробелы имени обычные — тест выше). Живая раскладка — снимки r6-banner-name 320/360/390.
  it('строка встречи переносится без одинокого последнего слова (text-wrap: pretty)', () => {
    const banner = readCss('practice-selfhelp.css').find((r) => r.media === '' && r.selectors.includes('.cp-session'));
    expect(banner?.body).toMatch(/text-wrap:\s*pretty/);
  });
});
