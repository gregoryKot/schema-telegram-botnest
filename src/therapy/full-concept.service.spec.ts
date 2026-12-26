// «Полная концептуализация»: сохранил → нашёл, главы не затирают друг друга,
// версия, нечитаемый шифротекст, ворота контроллера. Шифрование — настоящее.
import { loadWithKeys } from '../test-support/load-with-keys';
import type { AuthRequest } from '../api/request-utils';

const KEY = 'aa'.repeat(32);
const load = (key = KEY) =>
  loadWithKeys({ key }, () => ({
    /* eslint-disable @typescript-eslint/no-require-imports */
    ...(require('./full-concept.service') as typeof import('./full-concept.service')),
    ...(require('./full-concept.controller') as typeof import('./full-concept.controller')),
    ...(require('../utils/crypto') as typeof import('../utils/crypto')),
    /* eslint-enable @typescript-eslint/no-require-imports */
  }));

// Модули грузятся на уровне файла: внутри `it` они исказили бы замер мутаций.
const m = load();
const foreignKey = load('bb'.repeat(32));

interface Row {
  id: number;
  therapistId: bigint;
  clientId: bigint;
  data: unknown;
  updatedAt: Date;
}

function make(opts: { row?: Row; relation?: boolean; role?: string } = {}) {
  let row: Row | null = opts.row ?? null;
  let tick = Date.parse('2026-01-01T00:00:00.000Z');
  const fullConcept = {
    findUnique: jest.fn(() => Promise.resolve(row)),
    upsert: jest.fn((a: { create: Partial<Row>; update: Partial<Row> }) => {
      const next = row ? { ...row, ...a.update } : { id: 1, ...a.create };
      row = { ...next, updatedAt: new Date((tick += 1000)) } as Row;
      return Promise.resolve(row);
    }),
  };
  const prisma = {
    fullConcept,
    $transaction: jest.fn((fn: (tx: unknown) => unknown) => fn(prisma)),
  };
  const relations = {
    assertHasClient: jest.fn(() =>
      opts.relation === false
        ? Promise.reject(new Error('No active relation'))
        : Promise.resolve(),
    ),
  };
  const service = new m.FullConceptService(prisma as never, relations as never);
  const controller = new m.FullConceptController(service, {
    getUserRole: () => Promise.resolve(opts.role ?? 'THERAPIST'),
  } as never);
  return { service, controller, fullConcept, relations, stored: () => row };
}

const key = { therapistId: 1n, clientId: 50n };
const req = { webUser: { userId: 1n } } as AuthRequest;
const person = { age: '34', reasonNow: 'тревога перед встречами' };
const life = { problems: [{ id: 'p1', text: 'не спит' }] };

describe('FullConceptService', () => {
  it('строки нет — пустой документ без версии', async () => {
    expect(await make().service.get(key)).toEqual({
      data: {},
      version: null,
      unreadable: false,
    });
  });

  it('сохранил → нашёл; в строке шифротекст', async () => {
    const t = make();
    const saved = await t.service.save(key, null, { person });
    expect(await t.service.get(key)).toEqual(saved);
    expect(saved).toMatchObject({ data: { person }, unreadable: false });
    expect(typeof t.stored()?.data).toBe('string');
    expect(t.stored()?.data).not.toContain('тревога');
    expect(t.stored()).toMatchObject(key);
  });

  it('присланная глава заменяется целиком, остальные остаются', async () => {
    const t = make();
    const first = await t.service.save(key, null, { person, life });
    const next = await t.service.save(key, first.version, {
      person: { age: '35' },
    });
    expect(next.data).toEqual({ person: { age: '35' }, life });
  });

  it('чужие поля не пишутся, превышение предела — отказ без записи', async () => {
    const t = make();
    const saved = await t.service.save(key, null, {
      person: { age: '1', extra: 'x' },
      hack: {},
    });
    expect(saved.data).toEqual({ person: { age: '1' } });
    await expect(
      t.service.save(key, saved.version, { person: { age: 'я'.repeat(201) } }),
    ).rejects.toMatchObject({ status: 400 });
    expect(t.fullConcept.upsert).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['строка есть, а база — null', null],
    ['строка изменилась', '2020-01-01T00:00:00.000Z'],
  ])('%s — 409, ничего не записано', async (_n, base) => {
    const t = make();
    await t.service.save(key, null, { person });
    await expect(t.service.save(key, base, { life })).rejects.toMatchObject({
      status: 409,
    });
    expect(t.fullConcept.upsert).toHaveBeenCalledTimes(1);
  });

  it('правка исчезнувшего документа — 409', async () => {
    const t = make();
    await expect(
      t.service.save(key, '2026-01-01T00:00:00.000Z', { person }),
    ).rejects.toMatchObject({ status: 409 });
    expect(t.fullConcept.upsert).not.toHaveBeenCalled();
  });

  it('нечитаемый шифротекст: GET помечает, PUT — 409 и не перезаписывает', async () => {
    const blob = foreignKey.encryptJson({ person }) as string;
    const updatedAt = new Date('2026-02-02T00:00:00.000Z');
    const t = make({ row: { id: 1, ...key, data: blob, updatedAt } });
    expect(await t.service.get(key)).toEqual({
      data: {},
      version: updatedAt.toISOString(),
      unreadable: true,
    });
    await expect(
      t.service.save(key, updatedAt.toISOString(), { life }),
    ).rejects.toMatchObject({
      status: 409,
      response: { reason: 'unreadable_data' },
    });
    expect(t.fullConcept.upsert).not.toHaveBeenCalled();
    expect(t.stored()?.data).toBe(blob);
  });

  it('чужой клиент — ни чтения, ни записи базы', async () => {
    const t = make({ relation: false });
    await expect(t.controller.read(req, '50')).rejects.toThrow('No active');
    await expect(
      t.controller.save(req, '50', { baseVersion: null, patch: { person } }),
    ).rejects.toThrow('No active');
    expect(t.fullConcept.findUnique).not.toHaveBeenCalled();
    expect(t.fullConcept.upsert).not.toHaveBeenCalled();
  });

  it('не терапевт — 403 до проверки связи', async () => {
    const t = make({ role: 'CLIENT' });
    await expect(t.controller.read(req, '50')).rejects.toMatchObject({
      status: 403,
    });
    await expect(
      t.controller.save(req, '50', { baseVersion: null, patch: {} }),
    ).rejects.toMatchObject({ status: 403 });
    expect(t.relations.assertHasClient).not.toHaveBeenCalled();
  });
});
