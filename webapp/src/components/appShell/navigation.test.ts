// Юнит-тесты чистых утилит навигации/истории AppShell (правило CLAUDE.md:
// «новая логика = тест»). fillHistoryGaps раньше тестировалась только
// косвенно через AppShell.overlays.test.tsx — здесь дополнены граничные
// случаи (пустая история, отсутствие «сегодня», дырка длиной больше суток).
import { describe, it, expect } from 'vitest';
import { isAccountPath, sectionFromPath, fillHistoryGaps, navItemOf, openClientRoute, leaveClientTarget } from './navigation';
import { TODAY_DATE } from './useBootstrapLoad';

function addDays(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d + delta);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

describe('isAccountPath', () => {
  it('только сама страница аккаунта, не объединение и не разделы', () => {
    expect(isAccountPath('/account')).toBe(true);
    expect(isAccountPath('/account/')).toBe(true);
    for (const p of ['/account/merge', '/accounts', '/today', '/']) expect(isAccountPath(p)).toBe(false);
  });
});

describe('sectionFromPath', () => {
  it('распознаёт известные разделы, включая вложенный путь', () => {
    expect(sectionFromPath('/today')).toBe('today');
    expect(sectionFromPath('/diary')).toBe('diary');
    expect(sectionFromPath('/more')).toBe('more');
    expect(sectionFromPath('/schemas/abandonment')).toBe('schemas');
    expect(sectionFromPath('/practice')).toBe('practice');
    expect(sectionFromPath('/profile')).toBe('profile');
  });

  it('разделы, которых нет в меню, по-прежнему открываются по адресу', () => {
    for (const s of ['schemas', 'practice', 'profile'] as const) {
      expect(sectionFromPath('/' + s)).toBe(s);
    }
  });

  it('легаси-пути /help и /exercises редиректят на «практика»', () => {
    expect(sectionFromPath('/help')).toBe('practice');
    expect(sectionFromPath('/exercises')).toBe('practice');
  });

  it('неизвестный и пустой путь падают на «сегодня»', () => {
    expect(sectionFromPath('/cabinet')).toBe('today');
    expect(sectionFromPath('/')).toBe('today');
    expect(sectionFromPath('')).toBe('today');
  });
});

describe('fillHistoryGaps', () => {
  it('пустая история возвращается как есть', () => {
    expect(fillHistoryGaps([])).toEqual([]);
  });

  it('только «сегодня» без других дней ничего не меняет (нет с чем сравнивать дырки)', () => {
    const only = [{ date: TODAY_DATE, ratings: { safety: 5 } }];
    expect(fillHistoryGaps(only)).toEqual(only);
  });

  it('дырка между сегодня и старой оценкой заполняется пустыми днями, а не пропадает', () => {
    const twoAgo = addDays(TODAY_DATE, -2);
    const result = fillHistoryGaps([
      { date: TODAY_DATE, ratings: { safety: 5 } },
      { date: twoAgo, ratings: { safety: 2 } },
    ]);
    const dates = result.map(d => d.date);
    expect(dates).toContain(TODAY_DATE);
    expect(dates).toContain(addDays(TODAY_DATE, -1));
    expect(dates).toContain(twoAgo);
    const gapDay = result.find(d => d.date === addDays(TODAY_DATE, -1));
    expect(gapDay?.ratings).toEqual({});
  });

  it('без записи «сегодня» в исходных данных синтетическая запись не добавляется', () => {
    const yesterday = addDays(TODAY_DATE, -1);
    const result = fillHistoryGaps([{ date: yesterday, ratings: { safety: 3 } }]);
    expect(result.some(d => d.date === TODAY_DATE)).toBe(false);
    expect(result[0].date).toBe(yesterday);
  });
});

describe('navItemOf', () => {
  it('вложенные в «Ещё» разделы подсвечивают «Ещё»', () => {
    expect(navItemOf('/practice')).toBe('more');
    expect(navItemOf('/schemas')).toBe('more');
    expect(navItemOf('/profile')).toBe('more');
    expect(navItemOf('/diary')).toBe('diary');
    expect(navItemOf('/')).toBe('today');
  });
});

describe('открытие и закрытие карточки клиента (T-12, T-13)', () => {
  it('уже на карточке — перехода нет (прямой вход не пушит лишнюю запись)', () => {
    expect(openClientRoute('/cabinet/abcdefgh', 'abcdefgh')).toBeNull();
  });
  it('из списка — переход с меткой fromList; из других мест — без метки', () => {
    expect(openClientRoute('/cabinet', 'abcdefgh')).toEqual({ to: '/cabinet/abcdefgh', state: { fromList: true } });
    expect(openClientRoute('/cabinet/today', 'abcdefgh')).toEqual({ to: '/cabinet/abcdefgh' });
    expect(openClientRoute('/cabinet/qrspnmkj', 'abcdefgh')).toEqual({ to: '/cabinet/abcdefgh' });
  });
  it('уже на вкладке карточки — перехода нет', () => {
    // Ссылка на вкладку карточки: открытие не сбрасывает вкладку переходом на /cabinet/<код>.
    expect(openClientRoute('/cabinet/abcdefgh/tasks', 'abcdefgh')).toBeNull();
  });
  it('«Все клиенты»: пришли из списка — шаг назад, иначе — на список', () => {
    expect(leaveClientTarget({ fromList: true, __sheetStack: [] })).toBe(-1);
    expect(leaveClientTarget(null)).toBe('/cabinet');
    expect(leaveClientTarget({})).toBe('/cabinet');
  });
});
