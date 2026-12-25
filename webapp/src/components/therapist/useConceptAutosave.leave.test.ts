// @vitest-environment jsdom
// Уход во время сохранения и вторая вкладка (живой проход 2026-12-25). Поверх настоящих
// api.ts, apiClient.ts и apiCache: фейк — только fetch, иначе кэш GET из шва выпадает.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { api } from '../../api';
import { clearApiCache } from '../../../../shared/src/api/apiCache';
import { useConceptAutosave } from './useConceptAutosave';
import { conceptServer } from './conceptServer.test-helpers';

const CLIENT = 7;
const INITIAL = { id: 1, schemaIds: [], modeIds: ['vulnerable_child'], goals: 'опора', triggers: null, modeLinks: [], schemaLinks: [], updatedAt: '2026-11-08T10:00:00.000Z' };
type Sent = { method: string; body: Record<string, unknown>; keepalive: boolean };

let srv = conceptServer(INITIAL);
let sent: Sent[] = [];
let abort = () => {}; // так браузер обрывает запрос, уходя со страницы, — ДО pagehide
let replyAfterMs = 0; // сервер записал сразу, ответ в пути — как медленная сеть

async function fakeFetch(url: string, init: RequestInit = {}) {
  if (!String(url).includes('/api/therapy/conceptualization/')) return new Response('{}');
  const method = init.method ?? 'GET';
  const body = init.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {};
  if (method === 'POST') sent.push({ method, body, keepalive: init.keepalive === true });
  const reply = await (method === 'POST' ? srv.save(CLIENT, body) : srv.get()).then(
    (row) => new Response(JSON.stringify(row)),
    (e: { status: number; message: string }) => new Response(JSON.stringify({ message: e.message }), { status: e.status }),
  );
  if (replyAfterMs) await new Promise((r, reject) => { setTimeout(r, replyAfterMs); abort = () => reject(new TypeError('Failed to fetch')); });
  return reply;
}

async function opened() {
  const ref = { current: String(CLIENT) };
  const ctx = renderHook(() => useConceptAutosave(ref));
  const row = await api.getConceptualization(CLIENT);
  act(() => { ctx.result.current.loadConcept(row); });
  return ctx;
}
const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const leave = () => act(() => { window.dispatchEvent(new Event('pagehide')); });

beforeEach(() => {
  clearApiCache();
  srv = conceptServer(INITIAL);
  sent = [];
  replyAfterMs = 0;
  vi.useFakeTimers();
  vi.stubGlobal('fetch', vi.fn(fakeFetch));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('уход, пока прошлое сохранение в пути', () => {
  it('последние слова на сервере с первой же досылки: повторить закрытой вкладке некому', async () => {
    const { result } = await opened();
    replyAfterMs = 3000;
    act(() => { result.current.patchConcept({ goals: 'опора и' }); });
    await pass(700);
    act(() => { result.current.patchConcept({ goals: 'опора и границы' }); });
    leave();
    await pass(0);
    expect(sent).toHaveLength(2);
    expect(sent[1]).toMatchObject({ keepalive: true, body: { goals: 'опора и границы', afterOwnSave: true } });
    expect(srv.state.goals).toBe('опора и границы');
  });

  it('браузер оборвал запрос до pagehide: досылка всё равно знает, что версию сдвинуло своё', async () => {
    const { result } = await opened();
    replyAfterMs = 3000;
    act(() => { result.current.patchConcept({ goals: 'опора и' }); });
    await pass(700);
    act(() => { result.current.patchConcept({ goals: 'опора и границы' }); });
    await act(async () => { abort(); });
    leave();
    await pass(0);
    expect(sent[1]).toMatchObject({ keepalive: true, body: { goals: 'опора и границы', afterOwnSave: true } });
    expect(srv.state.goals).toBe('опора и границы');
  });

  it('досылка легла поверх чужой записи: вернулись — следующая правка чужое не откатывает', async () => {
    const { result } = await opened();
    replyAfterMs = 100;
    act(() => { result.current.patchConcept({ goals: 'опора и' }); });
    await pass(700);
    srv.writeElsewhere({ triggers: 'из другой вкладки' });
    act(() => { result.current.patchConcept({ goals: 'опора и границы' }); });
    leave();
    await pass(200);
    act(() => { result.current.patchConcept({ goals: 'опора, границы' }); });
    await pass(1000);
    expect(srv.state).toMatchObject({ goals: 'опора, границы', triggers: 'из другой вкладки' });
  });

  it('пауза в наборе длиннее срока автосохранения: вторая запись ждёт первую, а не ловит 409', async () => {
    const { result } = await opened();
    replyAfterMs = 3000;
    act(() => { result.current.patchConcept({ goals: 'опора и' }); });
    await pass(700);
    act(() => { result.current.patchConcept({ goals: 'опора и границы' }); });
    await pass(1500); // срок второй вышел, ответа на первую ещё нет
    expect(sent).toHaveLength(1);
    leave();
    await pass(0);
    expect(sent[1].body).toMatchObject({ goals: 'опора и границы', afterOwnSave: true });
    expect(srv.state.goals).toBe('опора и границы');
  });

  it('никто не уходил: вторая запись идёт сразу после ответа на первую, от её версии', async () => {
    const { result } = await opened();
    replyAfterMs = 3000;
    act(() => { result.current.patchConcept({ goals: 'опора и' }); });
    await pass(700);
    act(() => { result.current.patchConcept({ goals: 'опора и границы' }); });
    await pass(3700);
    expect(sent).toHaveLength(2);
    expect(sent[1].body).not.toHaveProperty('afterOwnSave');
    expect(srv.state.goals).toBe('опора и границы');
  });

  it('вернулись во вкладку: следующая правка сохраняется, флага на ней нет', async () => {
    const { result } = await opened();
    replyAfterMs = 3000;
    act(() => { result.current.patchConcept({ goals: 'опора и' }); });
    await pass(700);
    act(() => { result.current.patchConcept({ goals: 'опора и границы' }); });
    leave();
    await pass(3000);
    act(() => { result.current.patchConcept({ triggers: 'уход' }); });
    await pass(3700);
    expect(sent.map((s) => s.body.afterOwnSave)).toEqual([undefined, true, undefined]);
    expect(srv.state).toMatchObject({ goals: 'опора и границы', triggers: 'уход' });
    expect(result.current.saveStatus).toBe('saved');
  });

  it('без своего сохранения в пути досылка идёт без флага: чужую версию сервер не перекрывает', async () => {
    const { result } = await opened();
    act(() => { result.current.patchConcept({ goals: 'опора и' }); });
    leave();
    await pass(0);
    expect(sent[0].body).not.toHaveProperty('afterOwnSave');
  });
});

describe('строку изменила другая вкладка', () => {
  it('409 → перечитано мимо кэша: правка сохранена, чужая цела', async () => {
    const { result } = await opened(); // GET лёг в кэш вкладки и ещё «свежий»
    srv.writeElsewhere({ triggers: 'из другой вкладки' });
    act(() => { result.current.patchConcept({ goals: 'правка вкладки' }); });
    await pass(700);
    expect(result.current.saveStatus).toBe('saved');
    expect(srv.state).toMatchObject({ goals: 'правка вкладки', triggers: 'из другой вкладки' });
  });

  it('набранное, пока шло перечитывание, не возвращает чужому полю старое значение', async () => {
    const { result } = await opened();
    srv.writeElsewhere({ triggers: 'из другой вкладки' });
    replyAfterMs = 1000;
    act(() => { result.current.patchConcept({ goals: 'правка' }); });
    await pass(1500); // 409 ещё в пути
    act(() => { result.current.patchConcept({ goals: 'правка вкладки' }); });
    await pass(6000);
    expect(srv.state).toMatchObject({ goals: 'правка вкладки', triggers: 'из другой вкладки' });
    expect(result.current.localConcept.triggers).toBe('из другой вкладки');
  });

  it('вкладку скрыли, она жива: досылка после 409 перечитывает и повторяет с keepalive', async () => {
    const { result } = await opened();
    srv.writeElsewhere({ triggers: 'из другой вкладки' });
    act(() => { result.current.patchConcept({ goals: 'правка вкладки' }); });
    leave();
    await pass(0);
    expect(sent.map((s) => s.keepalive)).toEqual([true, true]);
    expect(srv.state).toMatchObject({ goals: 'правка вкладки', triggers: 'из другой вкладки' });
  });
});
