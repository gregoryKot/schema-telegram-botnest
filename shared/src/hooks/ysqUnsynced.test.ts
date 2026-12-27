// @vitest-environment jsdom
// «Путь клиента 2026-12-27»: ответы и итог теста, данные без связи, стирались
// перезагрузкой — серверная копия ложилась поверх незалитой местной.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { QUESTIONS, TOTAL_PAGES, useYsqTest } from './useYsqTest';
import { loadServerYsq, mirrorServerYsq } from './ysqMirrorSync';
import {
  writeYsqProgress,
  writeYsqResult,
  markYsqProgressSynced,
} from './ysqProgressStore';
import { YSQ_ANSWERS_COUNT } from './ysqSavedAnswers';
import { makeYsqServer } from './ysqServer.test-helpers';
import { YSQ_PROGRESS_KEY, YSQ_RESULT_KEY } from './ysqStorageKeys';
import { submitYsqResult } from './ysqSubmitResult';
import { mergeYsqDraft, pushYsqProgress } from './ysqUnsynced';

/** Первые n вопросов отвечены значением v. */
const filled = (n: number, v = 4) => QUESTIONS.map((_, i) => (i < n ? v : 0));
const count = (a?: number[]) => (a ?? []).filter((v) => v > 0).length;
const stored = (key: string) =>
  JSON.parse(localStorage.getItem(key) ?? 'null') as {
    answers: number[];
    synced?: boolean;
    fresh?: boolean;
  } | null;
const settle = () => act(() => vi.advanceTimersByTimeAsync(200));

type Server = ReturnType<typeof makeYsqServer>;
async function openTest(server: Server, autoResume = false) {
  const view = renderHook(() => useYsqTest({ api: server.api, autoResume }));
  await settle();
  return view;
}
type View = Awaited<ReturnType<typeof openTest>>;
async function answer(view: View, from: number, to: number, value = 4) {
  for (let i = from; i < to; i++) {
    act(() => view.result.current.selectAnswer(i, value));
    await settle();
  }
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ now: new Date('2026-12-27T10:00:00.000Z') });
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('число ответов в проверке формы = число вопросов', () => {
  expect(YSQ_ANSWERS_COUNT).toBe(QUESTIONS.length);
});

describe('ответы без связи переживают перезагрузку', () => {
  /** 10 ответов в сети, 15 без неё, приложение закрыто, связь вернулась. */
  async function tenOnlineFifteenOffline() {
    const server = makeYsqServer();
    const view = await openTest(server);
    act(() => view.result.current.handleStartFresh());
    await answer(view, 0, 10);
    expect(count(server.state.progress?.answers)).toBe(10);
    server.state.online = false;
    await answer(view, 10, 25);
    view.unmount();
    server.state.online = true;
    return server;
  }

  it('старт приложения: на месте 25, и они дошли до сервера', async () => {
    const server = await tenOnlineFifteenOffline();
    await mirrorServerYsq(server.api);
    await settle();
    expect(count(stored(YSQ_PROGRESS_KEY)?.answers)).toBe(25);
    expect(stored(YSQ_PROGRESS_KEY)?.synced).toBe(true);
    expect(server.state.progress).toEqual({ answers: filled(25), page: 25 });
  });

  it('открытие теста: на месте 25, и они дошли до сервера', async () => {
    const server = await tenOnlineFifteenOffline();
    const view = await openTest(server);
    expect(view.result.current.progressAnswered).toBe(25);
    expect(view.result.current.page).toBe(25);
    expect(count(server.state.progress?.answers)).toBe(25);
  });

  it('перезагрузка тоже без связи — 25 на месте', async () => {
    const server = await tenOnlineFifteenOffline();
    server.state.online = false;
    await expect(mirrorServerYsq(server.api)).rejects.toThrow('нет связи');
    const view = await openTest(server, true);
    expect(view.result.current.progressAnswered).toBe(25);
  });

  it('«Начать заново» без связи: прежние ответы не подмешиваются', async () => {
    const server = makeYsqServer({
      progress: { answers: filled(10, 6), page: 10 },
    });
    const view = await openTest(server);
    server.state.online = false;
    act(() => view.result.current.handleStartFresh());
    await answer(view, 0, 3, 1);
    view.unmount();
    server.state.online = true;
    await mirrorServerYsq(server.api);
    await settle();
    expect(server.state.progress?.answers).toEqual(filled(3, 1));
    expect(stored(YSQ_PROGRESS_KEY)?.fresh).toBeUndefined();
  });

  it('«Начать заново», закрыть без ответа, снова начать — прежние ответы не подмешиваются', async () => {
    const server = makeYsqServer({
      progress: { answers: filled(10, 6), page: 10 },
    });
    const view = await openTest(server);
    server.state.online = false;
    act(() => view.result.current.handleStartFresh());
    act(() => view.result.current.handleBack());
    act(() => view.result.current.handleStartFresh());
    await answer(view, 0, 2, 1);
    view.unmount();
    server.state.online = true;
    await mirrorServerYsq(server.api);
    await settle();
    expect(server.state.progress?.answers).toEqual(filled(2, 1));
  });

  it('тест уже открыт, а старт приложения дописал ответы другого устройства — следующий ответ их не затирает', async () => {
    writeYsqProgress(filled(2, 1), 2);
    const server = makeYsqServer({
      progress: { answers: filled(5, 6), page: 5 },
    });
    const view = await openTest(server, true);
    await mirrorServerYsq(server.api);
    await settle();
    await answer(view, 2, 3, 3);
    expect(server.state.progress?.answers.slice(0, 6)).toEqual([
      1, 1, 3, 6, 6, 0,
    ]);
  });

  it('тест сдан на другом устройстве позже — черновик не воскресает', async () => {
    writeYsqProgress(filled(20), 20);
    const server = makeYsqServer({
      result: {
        answers: filled(QUESTIONS.length, 2),
        completedAt: '2026-12-27T12:00:00.000Z',
      },
    });
    await mirrorServerYsq(server.api);
    await settle();
    expect(stored(YSQ_PROGRESS_KEY)).toBeNull();
    expect(server.state.progress).toBeNull();
  });

  it('часы устройства отстают: новый заход после известного итога остаётся', async () => {
    const answers = filled(QUESTIONS.length, 2);
    const completedAt = '2026-12-27T12:00:00.000Z';
    writeYsqResult(completedAt, answers, true);
    writeYsqProgress(filled(20), 20);
    const server = makeYsqServer({ result: { answers, completedAt } });
    await mirrorServerYsq(server.api);
    await settle();
    expect(count(server.state.progress?.answers)).toBe(20);
  });

  it('ответы с другого устройства не теряются, свой ответ важнее', () => {
    const local = { answers: [...filled(2, 1)], page: 2 };
    const merged = mergeYsqDraft(local, { answers: filled(5, 6), page: 5 });
    expect(merged.answers.slice(0, 6)).toEqual([1, 1, 6, 6, 6, 0]);
    expect(merged.page).toBe(5);
  });

  it('ответ, данный во время отправки, не считается залитым', async () => {
    const server = makeYsqServer();
    writeYsqProgress(filled(3), 3);
    pushYsqProgress(server.api, filled(3), 3);
    writeYsqProgress(filled(4), 3);
    await settle();
    expect(stored(YSQ_PROGRESS_KEY)?.synced).toBe(false);
  });

  it('ответ сервера, запрошенный до заливки, не откатывает залитое', async () => {
    writeYsqProgress(filled(10), 10, true);
    const server = makeYsqServer({
      progress: { answers: filled(10), page: 10 },
    });
    const loading = loadServerYsq(server.api);
    writeYsqProgress(filled(11), 11);
    markYsqProgressSynced(filled(11));
    expect(count((await loading).progress?.answers as number[])).toBe(11);
  });

  it('запись старой версии без отметки: остаётся, но на пустой сервер не уходит', async () => {
    const old = JSON.stringify({ answers: filled(5), page: 5 });
    localStorage.setItem(YSQ_PROGRESS_KEY, old);
    const server = makeYsqServer();
    await mirrorServerYsq(server.api);
    await mirrorServerYsq(server.api);
    await settle();
    expect(localStorage.getItem(YSQ_PROGRESS_KEY)).toBe(old);
    expect(server.state.progress).toBeNull();
  });
});

describe('итог, полученный без связи, переживает перезагрузку', () => {
  const last = TOTAL_PAGES - 1;
  /** На сервере прежний итог и 115 ответов нового захода; последний дан без связи. */
  async function finishedOffline() {
    const server = makeYsqServer({
      progress: { answers: filled(last, 5), page: last },
      result: {
        answers: filled(QUESTIONS.length, 1),
        completedAt: '2026-11-01T10:00:00.000Z',
      },
    });
    const view = await openTest(server, true);
    server.state.online = false;
    await answer(view, last, last + 1, 5);
    expect(view.result.current.resultSaveError).toBe(true);
    view.unmount();
    server.state.online = true;
    return server;
  }
  const finished = filled(QUESTIONS.length, 5);

  it('старт приложения и сразу открытый тест: итог на месте, отправлен один раз', async () => {
    const server = await finishedOffline();
    const start = mirrorServerYsq(server.api);
    const view = await openTest(server, true);
    await start;
    await settle();
    expect(view.result.current.phase).toBe('result');
    expect(view.result.current.answers).toEqual(finished);
    expect(server.state.result?.answers).toEqual(finished);
    expect(server.state.attempts).toBe(1);
    expect(server.state.progress).toBeNull();
    expect(stored(YSQ_RESULT_KEY)?.synced).toBe(true);
  });

  it('только открытый тест, на сервере итога ещё не было', async () => {
    const server = await finishedOffline();
    server.state.result = null;
    const view = await openTest(server, true);
    expect(view.result.current.phase).toBe('result');
    expect(server.state.result).toMatchObject({ answers: finished });
    expect(server.state.attempts).toBe(1);
  });

  it('досылка упала — баннер с повтором, итог остаётся незалитым', async () => {
    const server = await finishedOffline();
    server.api.saveYsqResult = () => Promise.reject(new Error('503'));
    const view = await openTest(server, true);
    expect(view.result.current.answers).toEqual(finished);
    expect(view.result.current.resultSaveError).toBe(true);
    expect(stored(YSQ_RESULT_KEY)?.synced).toBe(false);
  });

  it('тест пройден позже на другом устройстве — новый итог не перекрыт', async () => {
    const server = await finishedOffline();
    const newer = filled(QUESTIONS.length, 2);
    server.state.progress = null;
    server.state.result = {
      answers: newer,
      completedAt: '2026-12-28T10:00:00.000Z',
    };
    const view = await openTest(server, true);
    expect(view.result.current.answers).toEqual(newer);
    expect(server.state.attempts).toBe(0);
    expect(stored(YSQ_RESULT_KEY)).toMatchObject({
      answers: newer,
      synced: true,
    });
  });

  it('сервер итог принял, а ответ не дошёл — второй попытки нет, остаток прогресса убран', async () => {
    const server = await finishedOffline();
    server.state.result = {
      answers: finished,
      completedAt: '2026-12-27T10:00:01.000Z',
    };
    const view = await openTest(server, true);
    expect(view.result.current.phase).toBe('result');
    expect(server.state.attempts).toBe(0);
    expect(server.state.progress).toBeNull();
  });

  it('итог принят, а на другом устройстве начат новый заход с теми же первыми ответами — он цел', async () => {
    const server = await finishedOffline();
    server.state.result = {
      answers: finished,
      completedAt: '2026-12-27T10:00:01.000Z',
    };
    server.state.progress = { answers: filled(3, 5), page: 3 };
    await mirrorServerYsq(server.api);
    await settle();
    expect(count(server.state.progress?.answers)).toBe(3);
  });

  it('новый заход, начатый без связи после итога, не стёрт отправкой итога', async () => {
    const server = await finishedOffline();
    writeYsqProgress(filled(3, 2), 3);
    await mirrorServerYsq(server.api);
    await settle();
    expect(server.state.result?.answers).toEqual(finished);
    expect(server.state.progress).toEqual({ answers: filled(3, 2), page: 3 });
    expect(stored(YSQ_PROGRESS_KEY)?.synced).toBe(true);
  });

  it('залитый итог, удалённый на другом устройстве, обратно не уходит', async () => {
    writeYsqResult('2026-12-01T00:00:00.000Z', finished, true);
    const server = makeYsqServer();
    await mirrorServerYsq(server.api);
    await settle();
    expect(stored(YSQ_RESULT_KEY)).toBeNull();
    expect(server.state.attempts).toBe(0);
  });

  it('итог есть только на устройстве, рядом черновик — показан итог, а не ответы черновика', async () => {
    const old = { answers: finished, date: '2026-12-01T00:00:00.000Z' };
    localStorage.setItem(YSQ_RESULT_KEY, JSON.stringify(old));
    writeYsqProgress(filled(1), 1);
    const view = await openTest(makeYsqServer());
    expect(view.result.current.phase).toBe('result');
    expect(view.result.current.answers).toEqual(finished);
    expect(view.result.current.hasProgress).toBe(true);
  });

  it('два вызова с одним итогом — одна отправка, оба узнают исход', async () => {
    const server = makeYsqServer();
    const first = vi.fn();
    const second = vi.fn();
    void submitYsqResult(server.api, finished, first);
    void submitYsqResult(server.api, finished, second);
    await settle();
    expect(server.state.attempts).toBe(1);
    expect(first).toHaveBeenCalledWith(false);
    expect(second).toHaveBeenCalledWith(false);
  });
});
