// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { forgetPendingTicket, isOwnPendingTicket, rememberPendingTicket } from './pendingLoginTicket';

describe('pendingLoginTicket', () => {
  beforeEach(() => localStorage.clear());

  it('сохранённый код узнаётся в любом написании, чужой — нет', () => {
    rememberPendingTicket('K7M2-QX94', 1000);
    expect(isOwnPendingTicket('k7m2qx94', 2000)).toBe(true);
    expect(isOwnPendingTicket('K7M2QX95', 2000)).toBe(false);
  });

  it('ничего не сохранено, код пустой или билет устарел — не свой', () => {
    expect(isOwnPendingTicket('K7M2QX94')).toBe(false);
    rememberPendingTicket('K7M2QX94', 0);
    expect(isOwnPendingTicket('', 1000)).toBe(false);
    expect(isOwnPendingTicket('K7M2QX94', 11 * 60 * 1000)).toBe(false);
  });

  it('после forget код больше не свой; битая запись не роняет', () => {
    rememberPendingTicket('K7M2QX94');
    forgetPendingTicket();
    expect(isOwnPendingTicket('K7M2QX94')).toBe(false);
    localStorage.setItem('pending_login_ticket', 'K7M2QX94:oops');
    expect(isOwnPendingTicket('K7M2QX94')).toBe(false);
  });
});
