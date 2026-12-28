// Очередь входов кабинета (QA 2026-11, A-З7): один слой за раз, экран первого
// входа (путь, «ты/вы», согласия) раньше всего.
import { describe, it, expect } from 'vitest';
import { entryStep } from './entryQueue';

const base = { first: 'done' as const, linkHandled: true, join: false, reminderHint: 'skip' as const };

describe('entryStep', () => {
  it('экран первого входа раньше ссылки и напоминания; пока решаем — на экране ничего', () => {
    expect(entryStep({ ...base, first: 'show', join: true, reminderHint: 'show' })).toBe('first');
    expect(entryStep({ ...base, first: 'checking', linkHandled: false })).toBe('wait');
  });

  it('ссылка разбирается после первого экрана; пока не разобрана — очередь не кончилась', () => {
    expect(entryStep({ ...base, linkHandled: false })).toBe('wait');
    expect(entryStep({ ...base, join: true })).toBe('join');
  });

  it('подсказка про напоминание — после ссылки, перед концом; пока проверяем — ждём', () => {
    expect(entryStep({ ...base, reminderHint: 'checking' })).toBe('wait');
    expect(entryStep({ ...base, reminderHint: 'show' })).toBe('reminder');
    expect(entryStep({ ...base, reminderHint: 'show', join: true })).toBe('join');
  });

  it('всё решено — конец очереди', () => {
    expect(entryStep(base)).toBe('done');
  });
});
