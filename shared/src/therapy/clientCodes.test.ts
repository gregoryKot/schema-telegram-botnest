// Т8 (Б): ручки терапевта адресуют клиента кодом карточки. Шов «список пришёл → ручка ушла
// по коду» — через настоящие фабрики API и фейковый транспорт: экраны по-прежнему зовут id.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildSharedApi, type ApiTransport } from '../api/sharedApi';
import { createEntryApi } from '../api/entryApi';
import { createFormerClientsApi } from './formerClientsApi';
import { createPlanApi } from './plan/planApi';
import { createPathApi } from './path/pathApi';
import { createGuideMarksApi } from './guideMarks/guideMarksApi';
import {
  clientCode,
  forgetClientCodes,
  withClientCodes,
  withIndexCodes,
} from './clientCodes';

const calls: { path: string; body?: unknown }[] = [];
let reply: unknown = null;
const record = (path: string, body?: unknown) => {
  calls.push({ path, body });
  return Promise.resolve(reply);
};
const t = {
  get: vi.fn((p: string) => record(p)),
  post: vi.fn((p: string, b?: unknown) => record(p, b).then(() => undefined)),
  postJson: vi.fn(record),
  patchJson: vi.fn(record),
  putJson: vi.fn(record),
  del: vi.fn((p: string) => record(p).then(() => undefined)),
};
const api = {
  ...buildSharedApi(t as unknown as ApiTransport),
  ...createEntryApi(t as unknown as ApiTransport),
  ...createFormerClientsApi(t as never),
  ...createPlanApi(t as never),
  ...createPathApi(t as never),
  ...createGuideMarksApi(t as never),
};

/** Ответ следующего вызова — и сам вызов. */
async function answer<T>(body: unknown, call: () => Promise<T>): Promise<T> {
  reply = body;
  const out = await call();
  reply = null;
  return out;
}
const lastPath = () => calls[calls.length - 1].path;
const lastBody = () => calls[calls.length - 1].body as Record<string, unknown>;

beforeEach(() => {
  calls.length = 0;
});
afterEach(() => forgetClientCodes());

describe('список клиентов → ручки карточки по коду', () => {
  beforeEach(() =>
    answer(
      [
        { telegramId: -57, urlCode: 'ghjkmnpq' },
        { telegramId: 5 }, // старый сервер: кода нет
        { telegramId: 6, urlCode: 'mnpqrstv' }, // не по форме кода (t, v)
      ],
      api.getTherapyClients,
    ),
  );

  it('офлайн-клиент: пути карточки, плана, пути терапии и отметок — с кодом', async () => {
    await api.getTherapistNotes(-57);
    expect(lastPath()).toBe('/api/therapy/notes/ghjkmnpq');
    await api.getTherapistNote(-57, 9);
    expect(lastPath()).toBe('/api/therapy/notes/ghjkmnpq/one/9');
    await api.getTherapyPlan(-57);
    expect(lastPath()).toBe('/api/therapy/plan/ghjkmnpq');
    await api.setTherapyPathShown(-57, true);
    expect(lastPath()).toBe('/api/therapy/path/ghjkmnpq/shown');
    await api.getGuideMarks(-57);
    expect(lastPath()).toBe('/api/therapy/guide-marks/ghjkmnpq');
    await api.removeClient('-57');
    expect(lastPath()).toBe('/api/therapy/clients/ghjkmnpq');
  });

  it('кода нет или он не по форме — id, его сервер тоже принимает', async () => {
    await api.getTherapyClientData(5);
    expect(lastPath()).toBe('/api/therapy/client-data/5');
    await api.getTherapyClientData(6);
    expect(lastPath()).toBe('/api/therapy/client-data/6');
  });

  it('тела: задание клиенту и пункт плана нескольким клиентам — с кодом', async () => {
    await api.createTask({ type: 'custom', text: 'x', clientId: -57 });
    expect(lastBody().clientId).toBe('ghjkmnpq');
    await api.createTask({ type: 'custom', text: 'своё' });
    expect('clientId' in lastBody()).toBe(false);
    await api.createPlanItems({
      clientIds: ['-57', '5'],
      rubric: 'custom',
      text: 'x',
    });
    expect(lastBody().clientIds).toEqual(['ghjkmnpq', '5']);
  });

  it('выход из аккаунта забывает коды: следующему терапевту — id', async () => {
    forgetClientCodes();
    await api.getTherapistNotes(-57);
    expect(lastPath()).toBe('/api/therapy/notes/-57');
  });
});

describe('откуда ещё приходят коды', () => {
  it('новая офлайн-карточка (clients/virtual) — сразу по коду', async () => {
    await answer([{ telegramId: -58, urlCode: 'abcdefgh' }], () =>
      api.addVirtualClient('Ира'),
    );
    await api.requestYsq(-58);
    expect(lastPath()).toBe('/api/therapy/request-ysq/abcdefgh');
  });

  it('сверка «Да»: код карточки переезжает на аккаунт, «Нет» — адрес прежний', async () => {
    await answer(
      [{ telegramId: -57, urlCode: 'ghjkmnpq' }],
      api.getTherapyClients,
    );
    await answer(
      [{ clientId: 9, clientUrlCode: 'abcdefgh', cardId: 57 }],
      api.getCardClaims,
    );
    await api.resolveCardClaim(9, 57, false);
    expect(lastPath()).toBe('/api/therapy/card-claims/abcdefgh');
    await api.getTherapistNotes(9);
    expect(lastPath()).toBe('/api/therapy/notes/abcdefgh');
    await api.resolveCardClaim(9, 57, true);
    await api.getTherapistNotes(9);
    expect(lastPath()).toBe('/api/therapy/notes/ghjkmnpq');
  });

  it('concept-index: коды клиентов и заголовков', () => {
    withIndexCodes({
      clients: [{ clientId: '11', urlCode: 'abcdefgh' }],
      titles: [{ clientId: '12', urlCode: 'bcdefghj' }],
    });
    expect([clientCode('11'), clientCode(12)]).toEqual([
      'abcdefgh',
      'bcdefghj',
    ]);
  });

  it('бывший клиент — код завершённой связи, текущий — свой', async () => {
    withClientCodes([{ telegramId: 7, urlCode: 'abcdefgh' }]);
    await answer(
      { clients: [{ telegramId: 7, urlCode: 'mnpqrsab' }] },
      api.listFormerClients,
    );
    await api.getFormerNotes(7);
    expect(lastPath()).toBe('/api/therapy/former-clients/mnpqrsab/notes');
    await api.getTherapistNotes(7);
    expect(lastPath()).toBe('/api/therapy/notes/abcdefgh');
  });

  it('ответ не того вида не роняет вызов и кодов не даёт', async () => {
    await expect(answer(null, api.getTherapyClients)).resolves.toBeNull();
    expect(withIndexCodes({} as never)).toEqual({});
    expect(clientCode(-57)).toBe('-57');
  });

  it('код на входе остаётся кодом', () => {
    expect(clientCode('ghjkmnpq')).toBe('ghjkmnpq');
  });
});
