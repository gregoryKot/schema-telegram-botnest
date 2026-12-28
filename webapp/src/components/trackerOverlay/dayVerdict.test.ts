import { describe, it, expect } from 'vitest';
import { dayVerdict, lowStreak, verdictCard, verdictTitle, type PastDay } from './dayVerdict';

const IDS = ['attachment', 'autonomy', 'expression', 'play', 'limits'];
const TODAY = '2026-12-28';
const COUNT = { filled: 5, total: 5 };
const tr = (ty: string) => ty;
const fill = (v: number, over: Record<string, number> = {}) => ({ ...Object.fromEntries(IDS.map((id) => [id, v])), ...over });
const days = (...dates: string[]): PastDay[] => dates.map((date) => ({ date, ratings: fill(8, { attachment: 3 }) }));
const verdict = (ratings: Record<string, number>, past: PastDay[] = []) => dayVerdict(IDS, ratings, past, TODAY);

describe('lowStreak — только календарные дни подряд', () => {
  it('пропущенный день обрывает счёт', () => {
    expect(lowStreak('attachment', days('2026-12-27', '2026-12-26'), TODAY)).toBe(3);
    expect(lowStreak('attachment', days('2026-12-26', '2026-12-25'), TODAY)).toBe(1);
  });

  it('высокая или пустая оценка обрывает счёт', () => {
    expect(lowStreak('autonomy', days('2026-12-27'), TODAY)).toBe(1);
  });
});

describe('dayVerdict и тексты', () => {
  const low = fill(8, { attachment: 3 });

  it('обычный день: «меньше всего сегодня», один день — не вывод', () => {
    const v = verdict(low);
    expect(v).toEqual({ kind: 'low', focus: ['attachment'], streak: 1 });
    expect(verdictTitle(v, COUNT)).toBe('Меньше всего сегодня привязанности');
    expect(verdictCard(v, false, tr)).toMatchObject({ title: 'Один день ещё ничего не значит', invite: false });
  });

  it('второй день — ещё не вывод, третий — приглашение разобрать', () => {
    const second = verdict(low, days('2026-12-27'));
    expect(verdictTitle(second, COUNT)).toBe('Привязанности не хватает второй день');
    expect(verdictCard(second, false, tr).invite).toBe(false);
    const third = verdict(low, days('2026-12-27', '2026-12-26'));
    expect(verdictTitle(third, COUNT)).toBe('Привязанности не хватает третий день');
    expect(verdictCard(third, false, tr)).toMatchObject({ title: 'Что происходит с тобой в такие дни?', invite: true });
  });

  it('семь и больше дней — «уже неделю»', () => {
    const past = days(...['27', '26', '25', '24', '23', '22'].map((d) => `2026-12-${d}`));
    expect(verdictTitle(verdict(low, past), COUNT)).toBe('Привязанности не хватает уже неделю');
  });

  it('третий день низкой важнее сегодняшнего минимума другой', () => {
    const v = verdict(fill(8, { attachment: 4, play: 2 }), days('2026-12-27', '2026-12-26'));
    expect(v).toEqual({ kind: 'low', focus: ['attachment'], streak: 3 });
  });

  it('две равные низкие называются обе, все низкие — «всё сразу»', () => {
    expect(verdictTitle(verdict(fill(8, { attachment: 3, autonomy: 3 })), COUNT)).toBe('Меньше всего сегодня привязанности и автономии');
    expect(verdictTitle(verdict(fill(2)), COUNT)).toBe('Сегодня мало всего сразу');
  });

  it('высокое низким не зовём; все равны — никого не выделяем', () => {
    const v = verdict(fill(8, { play: 6 }));
    expect(v).toEqual({ kind: 'calm', focus: ['play'] });
    expect(verdictTitle(v, COUNT)).toBe('Сегодня ничего сильно не проседает');
    expect(verdict(fill(7))).toEqual({ kind: 'calm', focus: [] });
  });

  it('не всё оценено — «отмечено N из M», прошлый день — с датой', () => {
    expect(verdictTitle(verdict({ attachment: 2 }), { filled: 1, total: 5 })).toBe('Отмечено 1 из 5');
    expect(verdictTitle(verdict(low), COUNT, '10 июля')).toBe('Меньше всего 10 июля привязанности');
    expect(verdictCard(verdict(low), true, tr).title).toBe('День отмечен');
  });
});
