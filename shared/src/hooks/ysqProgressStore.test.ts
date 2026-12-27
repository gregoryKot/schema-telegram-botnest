// @vitest-environment jsdom
// Хранилище YSQ на устройстве: единственный писатель ключей ysq_progress и ysq_result.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  writeYsqProgress,
  clearYsqProgress,
  writeYsqResult,
  clearYsqResult,
  markYsqResultSynced,
  YSQ_PROGRESS_EVENT,
} from './ysqProgressStore';
import { reconcileYsqMirror, mirrorServerYsq } from './ysqMirrorSync';
import { pushYsqProgress } from './ysqUnsynced';
import { makeYsqServer } from './ysqServer.test-helpers';
import { YSQ_PROGRESS_KEY, YSQ_RESULT_KEY } from './ysqStorageKeys';

beforeEach(() => localStorage.clear());

describe('ysqProgressStore', () => {
  it('writeYsqResult кладёт дату и ответы', () => {
    writeYsqResult('2026-11-05T10:00:00.000Z', [1, 2, 3]);
    expect(JSON.parse(localStorage.getItem(YSQ_RESULT_KEY)!)).toEqual({
      date: '2026-11-05T10:00:00.000Z',
      answers: [1, 2, 3],
      synced: false,
    });
  });

  it('clearYsqResult убирает ключ', () => {
    writeYsqResult('2026-11-05', [1]);
    clearYsqResult();
    expect(localStorage.getItem(YSQ_RESULT_KEY)).toBeNull();
  });

  it('writeYsqProgress кладёт ключ и шлёт событие с числом ответов', () => {
    const listener = vi.fn();
    window.addEventListener(YSQ_PROGRESS_EVENT, listener);
    writeYsqProgress([1, 0, 3], 2);
    window.removeEventListener(YSQ_PROGRESS_EVENT, listener);
    expect(localStorage.getItem(YSQ_PROGRESS_KEY)).not.toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
    expect((listener.mock.calls[0][0] as CustomEvent).detail).toBe(2);
  });

  it('clearYsqProgress убирает ключ и шлёт «прогресса нет»', () => {
    writeYsqProgress([1], 0);
    const listener = vi.fn();
    window.addEventListener(YSQ_PROGRESS_EVENT, listener);
    clearYsqProgress();
    window.removeEventListener(YSQ_PROGRESS_EVENT, listener);
    expect(localStorage.getItem(YSQ_PROGRESS_KEY)).toBeNull();
    expect((listener.mock.calls[0][0] as CustomEvent).detail).toBeNull();
  });

  describe('сверка с сервером (удалено на другом устройстве)', () => {
    it('устройство Б: залитое раньше стирается, если на сервере пусто', () => {
      // Б получило итог и прогресс с сервера (synced), А их удалило.
      writeYsqResult('2026-11-05', [1, 2], true);
      writeYsqProgress([1, 0], 1, true);
      reconcileYsqMirror(null, null);
      expect(localStorage.getItem(YSQ_RESULT_KEY)).toBeNull();
      expect(localStorage.getItem(YSQ_PROGRESS_KEY)).toBeNull();
    });

    it('ещё не залитое остаётся, пока сервер пуст', () => {
      writeYsqResult('2026-11-05', [1, 2]);
      writeYsqProgress([1, 0], 1);
      reconcileYsqMirror(null, null);
      expect(localStorage.getItem(YSQ_RESULT_KEY)).not.toBeNull();
      expect(localStorage.getItem(YSQ_PROGRESS_KEY)).not.toBeNull();
    });

    it('после успешной заливки запись считается залитой', () => {
      writeYsqResult('2026-11-05', [1, 2]);
      markYsqResultSynced([1, 2]);
      reconcileYsqMirror(null, null);
      expect(localStorage.getItem(YSQ_RESULT_KEY)).toBeNull();
    });

    it('сервер хранит запись — локальная не трогается', () => {
      writeYsqResult('2026-11-05', [1, 2], true);
      reconcileYsqMirror(null, { answers: [1, 2] });
      expect(localStorage.getItem(YSQ_RESULT_KEY)).not.toBeNull();
    });
  });
  describe('загрузка и фоновая заливка', () => {
    it('незаконченный тест с сервера ложится на устройство залитым', async () => {
      await mirrorServerYsq(
        makeYsqServer({ progress: { answers: [1, 2], page: 1 } }).api,
      );
      const saved = JSON.parse(
        localStorage.getItem(YSQ_PROGRESS_KEY) ?? 'null',
      );
      expect(saved.synced).toBe(true);
      // сервер потом очистили на другом устройстве — копия уходит, а не заливается обратно
      reconcileYsqMirror(null, null);
      expect(localStorage.getItem(YSQ_PROGRESS_KEY)).toBeNull();
    });

    it('есть итог на сервере — прогресс с сервера не пишется', async () => {
      await mirrorServerYsq(
        makeYsqServer({
          progress: { answers: [1], page: 0 },
          result: { answers: [1, 2], completedAt: '2026-11-05T00:00:00.000Z' },
        }).api,
      );
      expect(localStorage.getItem(YSQ_PROGRESS_KEY)).toBeNull();
    });

    it('заливка: принял сервер — залито; сбой — остаётся не залитым', async () => {
      writeYsqProgress([1, 0], 1);
      await new Promise<void>((done) => {
        pushYsqProgress(
          { saveYsqProgress: () => Promise.resolve() },
          [1, 0],
          1,
        );
        setTimeout(done, 0);
      });
      expect(JSON.parse(localStorage.getItem(YSQ_PROGRESS_KEY)!).synced).toBe(
        true,
      );

      localStorage.clear();
      writeYsqProgress([1, 0], 1);
      const err = vi.spyOn(console, 'error').mockImplementation(() => {});
      await new Promise<void>((done) => {
        pushYsqProgress(
          { saveYsqProgress: () => Promise.reject(new Error('x')) },
          [1, 0],
          1,
        );
        setTimeout(done, 0);
      });
      expect(
        JSON.parse(localStorage.getItem(YSQ_PROGRESS_KEY)!).synced,
      ).not.toBe(true);
      err.mockRestore();
    });
  });
});
