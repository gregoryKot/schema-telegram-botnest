// @vitest-environment jsdom
// Отказ хранилища не бросает; квота на записи не оставляет устаревший черновик YSQ.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { writeYsqProgress, writeYsqResult } from '../hooks/ysqProgressStore';
import { YSQ_PROGRESS_KEY } from '../hooks/ysqStorageKeys';
import {
  readLocal,
  readSession,
  writeLocal,
  writeSession,
} from './safeLocalStorage';

const refuse = () => {
  throw new DOMException('quota', 'QuotaExceededError');
};

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('safeLocalStorage — отказ хранилища', () => {
  it('session: чтение даёт null, запись — false', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);
    expect(readSession('k')).toBeNull();
    expect(writeSession('k', '1')).toBe(false);
    expect(writeLocal('k', '1')).toBe(false);
  });

  it('квота: прежний черновик удаляется, итог сообщает «не записан»', () => {
    writeYsqProgress([1, 0], 0);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);
    writeYsqProgress([1, 2], 1);
    expect(readLocal(YSQ_PROGRESS_KEY)).toBeNull();
    expect(writeYsqResult('2026-01-01', [1, 2])).toBe(false);
  });
});
