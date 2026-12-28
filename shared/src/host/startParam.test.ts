// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { maxLoginLink, parseStartParam, urlStartParam } from './startParam';

describe('parseStartParam', () => {
  it('pair_/therapy_ дают присоединение с кодом', () => {
    expect(parseStartParam('pair_AB12')).toEqual({
      kind: 'join',
      joinKind: 'pair',
      code: 'AB12',
    });
    expect(parseStartParam('therapy_XY')).toEqual({
      kind: 'join',
      joinKind: 'therapy',
      code: 'XY',
    });
  });
  it('префикс без кода игнорируется', () => {
    expect(parseStartParam('pair_')).toBeNull();
    expect(parseStartParam('therapy_')).toBeNull();
  });
  it('diaries и tracker', () => {
    expect(parseStartParam('diaries')).toEqual({ kind: 'diaries' });
    expect(parseStartParam('tracker')).toEqual({ kind: 'tracker' });
  });
  it('week и case — кнопки «Итоги недели» и «Разобрать момент»', () => {
    expect(parseStartParam('week')).toEqual({ kind: 'week' });
    expect(parseStartParam('case')).toEqual({ kind: 'case' });
    expect(parseStartParam('weekX')).toBeNull();
  });
  // Аудит 2026-11, U2: уведомления о задании и тесте открывали «Сегодня».
  it('tasks — «Задания», tasks_<id> — задание по id, ysq — тест на схемы', () => {
    expect(parseStartParam('tasks')).toEqual({ kind: 'tasks' });
    expect(parseStartParam('tasks_42')).toEqual({ kind: 'tasks', taskId: 42 });
    expect(parseStartParam('ysq')).toEqual({ kind: 'ysq' });
    expect(parseStartParam('selfmap')).toEqual({ kind: 'selfmap' });
    expect(parseStartParam('selfmapX')).toBeNull();
  });
  it('id задания — только целое положительное число', () => {
    for (const bad of [
      'tasks_',
      'tasks_0',
      'tasks_-1',
      'tasks_1e3',
      'tasks_abc',
      'tasks_1.5',
      'tasks_12345678901',
    ]) {
      expect(parseStartParam(bad), bad).toBeNull();
    }
    expect(parseStartParam('ysqX')).toBeNull();
  });
  // Вход на сайт через MAX: код — 8 знаков алфавита билета, остальное — мусор.
  it.each(['login_K7M2QX94', 'login_ABCDEFGH'])(
    '%s — сверка входа с кодом',
    (raw) => {
      expect(parseStartParam(raw)).toEqual({
        kind: 'login',
        code: raw.slice(6),
      });
    },
  );

  it.each([
    'login_',
    'login_K7M2',
    'login_K7M2QX94Z',
    'login_k7m2qx94',
    'login_K7M2QX9O',
    'login_K7M2QX91',
  ])('%s — битый код игнорируется', (raw) => {
    expect(parseStartParam(raw)).toBeNull();
  });

  it('ссылка входа через MAX разбирается обратно в тот же код', () => {
    const link = maxLoginLink('schemebot', 'K7M2QX94');
    expect(link).toBe('https://max.ru/schemebot?startapp=login_K7M2QX94');
    expect(parseStartParam(urlStartParam(new URL(link).search))).toEqual({
      kind: 'login',
      code: 'K7M2QX94',
    });
  });

  it('неизвестное, пустое и null игнорируются', () => {
    expect(parseStartParam('settings')).toBeNull();
    expect(parseStartParam('diariesX')).toBeNull();
    expect(parseStartParam('')).toBeNull();
    expect(parseStartParam(null)).toBeNull();
    expect(parseStartParam(undefined)).toBeNull();
  });
});

describe('urlStartParam', () => {
  it('startapp, затем start_param; без них — null', () => {
    expect(urlStartParam('?startapp=tasks_7&x=1')).toBe('tasks_7');
    expect(urlStartParam('?start_param=ysq')).toBe('ysq');
    expect(urlStartParam('?x=1')).toBeNull();
    expect(urlStartParam('')).toBeNull();
  });
});
