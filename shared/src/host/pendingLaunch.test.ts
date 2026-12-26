// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import {
  forgetInvite,
  keepInvite,
  PENDING_INVITE_KEY,
  PENDING_LAUNCH_KEY,
  rememberLaunchParam,
  showInvite,
  takeLaunchParam,
} from './pendingLaunch';

// Аудит 2026-11, U3: ссылка-приглашение на сайт открывается без входа, а
// /login теряет адрес. Параметр ждёт входа в localStorage.
describe('отложенный до входа параметр запуска', () => {
  beforeEach(() => localStorage.clear());

  it('сохранил до входа → забрал после входа, ровно один раз', () => {
    rememberLaunchParam('?startapp=tasks_7', 1000);
    expect(takeLaunchParam(2000)).toBe('tasks_7');
    expect(takeLaunchParam(2000)).toBeNull();
    expect(localStorage.getItem(PENDING_LAUNCH_KEY)).toBeNull();
  });

  it('старше часа — брошенная ссылка: не срабатывает и стирается', () => {
    rememberLaunchParam('?startapp=tasks', 0);
    expect(takeLaunchParam(3_600_001)).toBeNull();
    expect(localStorage.getItem(PENDING_LAUNCH_KEY)).toBeNull();
  });

  it('адрес без параметра или с неизвестным не трогает отложенное', () => {
    rememberLaunchParam('?startapp=ysq', 0);
    rememberLaunchParam('?x=1', 0);
    rememberLaunchParam('?startapp=evil', 0);
    expect(takeLaunchParam(1)).toBe('ysq');
  });

  it('битая запись — null, не исключение', () => {
    localStorage.setItem(PENDING_LAUNCH_KEY, '{oops');
    expect(takeLaunchParam()).toBeNull();
    localStorage.setItem(
      PENDING_LAUNCH_KEY,
      JSON.stringify({ raw: 1, at: 'x' }),
    );
    expect(takeLaunchParam()).toBeNull();
  });
});

// Приглашение живёт до ответа человека, а не до чтения.
describe('приглашение, ждущее ответа', () => {
  const DAY = 86_400_000;
  beforeEach(() => localStorage.clear());

  it('чтение не стирает, стирает ответ', () => {
    rememberLaunchParam('?startapp=therapy_ABC', 0);
    expect(showInvite(1)).toBe('therapy_ABC');
    expect(showInvite(2)).toBe('therapy_ABC');
    forgetInvite();
    expect(showInvite(3)).toBeNull();
  });

  it('живёт столько же, сколько код на сервере, потом стирается', () => {
    keepInvite('pair_AB', 0);
    expect(showInvite(7 * DAY)).toBe('pair_AB');
    expect(showInvite(7 * DAY + 1)).toBeNull();
    expect(localStorage.getItem(PENDING_INVITE_KEY)).toBeNull();
  });

  it('показ срок не продлевает', () => {
    rememberLaunchParam('?startapp=pair_AB', 0);
    showInvite(DAY);
    expect(showInvite(7 * DAY)).toBe('pair_AB');
    expect(showInvite(7 * DAY + 1)).toBeNull();
  });

  it('никому из вошедших не показанное живёт сутки: чьё оно, неизвестно', () => {
    rememberLaunchParam('?startapp=pair_AB', 0);
    expect(showInvite(DAY + 1)).toBeNull();
    expect(localStorage.getItem(PENDING_INVITE_KEY)).toBeNull();
  });

  it('keepInvite хранит только приглашение', () => {
    keepInvite('tasks_7', 0);
    keepInvite(null, 0);
    expect(showInvite(1)).toBeNull();
  });

  it('приглашение и другая ссылка лежат порознь', () => {
    rememberLaunchParam('?startapp=therapy_ABC', 0);
    rememberLaunchParam('?startapp=tasks_7', 0);
    expect(takeLaunchParam(1)).toBe('tasks_7');
    expect(showInvite(1)).toBe('therapy_ABC');
  });

  it('битая запись — null, не исключение', () => {
    localStorage.setItem(PENDING_INVITE_KEY, '{oops');
    expect(showInvite()).toBeNull();
  });
});
