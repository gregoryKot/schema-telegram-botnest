// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { clearLocalData } from './clearLocalData';
import {
  rememberLaunchParam,
  showInvite,
  takeLaunchParam,
} from '../host/pendingLaunch';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => vi.restoreAllMocks());

describe('clearLocalData', () => {
  it('чистит local/session storage, сохраняя только тему и решение по кукам', () => {
    localStorage.setItem('app_theme', 'dark');
    localStorage.setItem('cookie_consent', 'accepted');
    // Клинический контент, зеркалённый в localStorage — на общем устройстве
    // его обязан стереть выход (следующий человек не должен прочитать).
    localStorage.setItem('ysq_result', 'секретные ответы');
    sessionStorage.setItem('temp', '1');

    clearLocalData();

    expect(localStorage.getItem('app_theme')).toBe('dark');
    expect(localStorage.getItem('cookie_consent')).toBe('accepted');
    expect(localStorage.getItem('ysq_result')).toBeNull();
    expect(sessionStorage.getItem('temp')).toBeNull();
  });

  it('keep-ключа нет в хранилище → не восстанавливает его (ветка v === null)', () => {
    // Ни тема, ни cookie-баннер не заданы — цикл восстановления идёт по ветке
    // «значения нет» и ничего не пишет обратно; хранилище остаётся пустым.
    localStorage.setItem('ysq_progress', 'черновик');
    clearLocalData();
    expect(localStorage.getItem('ysq_progress')).toBeNull();
    expect(localStorage.getItem('app_theme')).toBeNull();
    expect(localStorage.length).toBe(0);
  });

  // Хвост волны 4 (#1024): ссылка из уведомления, открытая без входа, ждёт
  // входа; вход в другой аккаунт (ensureDataOwner) стирал её вместе с чужими
  // данными — ссылку приходилось открывать ещё раз.
  it('отложенная ссылка запуска переживает очистку', () => {
    rememberLaunchParam('?startapp=tasks');
    clearLocalData();
    expect(takeLaunchParam()).toBe('tasks');
  });

  it('приглашение, ждущее входа, переживает очистку; уже показанное вошедшему — нет', () => {
    rememberLaunchParam('?startapp=therapy_ABC');
    clearLocalData();
    expect(showInvite()).toBe('therapy_ABC');
    // Теперь его видел вошедший: следующий за общим устройством — уже другой человек.
    clearLocalData();
    expect(showInvite()).toBeNull();
  });

  it('недоступное хранилище (приватный режим/квота) не роняет выход', () => {
    vi.spyOn(Storage.prototype, 'clear').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(() => clearLocalData()).not.toThrow();
  });
});
