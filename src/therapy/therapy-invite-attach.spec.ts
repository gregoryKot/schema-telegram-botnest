// Перенос данных офлайн-карточки на аккаунт при подключении по приглашению из
// карточки. Мок Prisma в стиле therapy-invite.spec.ts; живой проход — e2e
// test/therapy-invite-attach.e2e-spec.ts.
import { readFileSync } from 'fs';
import { join } from 'path';
import type { PrismaService } from '../prisma/prisma.service';
import { attachOfflineCard } from './therapy-invite-attach';

const TH = 1n;
const CLIENT = 50n;
const old = new Date('2026-01-01T00:00:00Z');
const recent = new Date('2026-06-01T00:00:00Z');

interface Opts {
  card?: Record<string, unknown> | null;
  target?: Record<string, unknown> | null;
  offlineConc?: { id: number; updatedAt: Date } | null;
  offlineFull?: { id: number; updatedAt: Date; data?: unknown } | null;
  existingFull?: { id: number; updatedAt: Date; data?: unknown } | null;
  existingConc?: { id: number; updatedAt: Date } | null;
  accountPath?: { id: number } | null;
}

function make(o: Opts) {
  const calls: string[] = [];
  const rec = (name: string, ret?: unknown) =>
    jest.fn((..._a: unknown[]) => {
      calls.push(name);
      return Promise.resolve(ret);
    });
  const card =
    o.card === undefined
      ? {
          id: 7,
          urlCode: 'kdbgqafs',
          virtualClientName: 'enc:card',
          therapistMemo: 'enc:memo-card',
          therapyStartDate: '2026-02-02',
          nextSession: '2026-12-01',
          meetingDays: [1, 3],
        }
      : o.card;
  const target =
    o.target === undefined
      ? {
          id: 100,
          clientAlias: null,
          therapistMemo: null,
          therapyStartDate: null,
          nextSession: null,
          meetingDays: [],
        }
      : o.target;
  const conc = jest.fn(async (args: { where: { clientId: bigint } }) =>
    args.where.clientId === -7n
      ? (o.offlineConc ?? null)
      : (o.existingConc ?? null),
  );
  const tx = {
    therapyRelation: {
      findFirst: jest
        .fn()
        .mockResolvedValueOnce(card)
        .mockResolvedValueOnce(target),
      update: rec('rel.update'),
      updateMany: rec('rel.updateMany'),
      deleteMany: rec('rel.deleteMany'),
      delete: rec('rel.delete'),
    },
    userTask: { updateMany: rec('task.updateMany') },
    therapistNote: { updateMany: rec('note.updateMany') },
    modeMap: { updateMany: rec('map.updateMany') },
    therapyPlanItem: { updateMany: rec('plan.updateMany') },
    therapyPath: {
      findFirst: jest.fn(async () => o.accountPath ?? null),
      deleteMany: rec('path.deleteMany'),
      updateMany: rec('path.updateMany'),
    },
    guideMark: {
      findMany: jest.fn(async () => [
        { address: 'mode:x/when', fragmentKey: '' },
      ]),
      deleteMany: rec('mark.deleteMany'),
      updateMany: rec('mark.updateMany'),
    },
    clientConceptualization: {
      findFirst: conc,
      update: rec('conc.update'),
      delete: rec('conc.delete'),
    },
    fullConcept: {
      findFirst: jest.fn(async (args: { where: { clientId: bigint } }) =>
        args.where.clientId === -7n
          ? (o.offlineFull ?? null)
          : (o.existingFull ?? null),
      ),
      update: rec('full.update'),
      delete: rec('full.delete'),
    },
  };
  const prisma = {
    $transaction: jest.fn((cb: (t: unknown) => unknown) => cb(tx)),
  } as unknown as PrismaService;
  return { tx, prisma, calls };
}

describe('attachOfflineCard', () => {
  it('задания, заметки и карты переезжают с -R на аккаунт в одной транзакции', async () => {
    const { tx, prisma } = make({});
    expect(await attachOfflineCard(prisma, TH, CLIENT, 7)).toBe(true);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.userTask.updateMany).toHaveBeenCalledWith({
      where: { userId: -7n, assignedBy: TH },
      data: { userId: CLIENT },
    });
    for (const d of [tx.therapistNote, tx.modeMap, tx.therapyPlanItem])
      expect(d.updateMany).toHaveBeenCalledWith({
        where: { therapistId: TH, clientId: -7n },
        data: { clientId: CLIENT },
      });
  });

  it('отметки справочника переезжают; адрес, уже отмеченный на аккаунте, — нет', async () => {
    const { tx, prisma, calls } = make({});
    await attachOfflineCard(prisma, TH, CLIENT, 7);
    expect(tx.guideMark.deleteMany).toHaveBeenCalledWith({
      where: {
        therapistId: TH,
        clientId: -7n,
        OR: [{ address: 'mode:x/when', fragmentKey: '' }],
      },
    });
    expect(tx.guideMark.updateMany).toHaveBeenCalledWith({
      where: { therapistId: TH, clientId: -7n },
      data: { clientId: CLIENT },
    });
    expect(calls.indexOf('mark.deleteMany')).toBeLessThan(
      calls.indexOf('mark.updateMany'),
    );
  });

  it('путь карточки переезжает на аккаунт, если у пары пути ещё нет', async () => {
    const { tx, prisma } = make({});
    await attachOfflineCard(prisma, TH, CLIENT, 7);
    expect(tx.therapyPath.findFirst).toHaveBeenCalledWith({
      where: { therapistId: TH, clientId: CLIENT },
      select: { id: true },
    });
    expect(tx.therapyPath.updateMany).toHaveBeenCalledWith({
      where: { therapistId: TH, clientId: -7n },
      data: { clientId: CLIENT },
    });
    expect(tx.therapyPath.deleteMany).not.toHaveBeenCalled();
  });

  it('путь у аккаунта уже есть — карточный удаляется, а не переносится (unique по паре)', async () => {
    const { tx, prisma } = make({ accountPath: { id: 3 } });
    await attachOfflineCard(prisma, TH, CLIENT, 7);
    expect(tx.therapyPath.deleteMany).toHaveBeenCalledWith({
      where: { therapistId: TH, clientId: -7n },
    });
    expect(tx.therapyPath.updateMany).not.toHaveBeenCalled();
  });

  it('концептуализация только на карточке — переводится на аккаунт', async () => {
    const { tx, prisma } = make({ offlineConc: { id: 1, updatedAt: old } });
    await attachOfflineCard(prisma, TH, CLIENT, 7);
    expect(tx.clientConceptualization.delete).not.toHaveBeenCalled();
    expect(tx.clientConceptualization.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { clientId: CLIENT },
    });
  });

  it('обе есть, карточка новее — existing удалена, карточка переведена', async () => {
    const { tx, prisma, calls } = make({
      offlineConc: { id: 1, updatedAt: recent },
      existingConc: { id: 2, updatedAt: old },
    });
    await attachOfflineCard(prisma, TH, CLIENT, 7);
    expect(tx.clientConceptualization.delete).toHaveBeenCalledWith({
      where: { id: 2 },
    });
    expect(tx.clientConceptualization.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { clientId: CLIENT },
    });
    expect(calls.indexOf('conc.delete')).toBeLessThan(
      calls.indexOf('conc.update'),
    );
  });

  it.each([
    ['existing новее', old, recent],
    ['равны', recent, recent],
  ])('обе есть, %s — карточная удалена', async (_n, off, ex) => {
    const { tx, prisma } = make({
      offlineConc: { id: 1, updatedAt: off },
      existingConc: { id: 2, updatedAt: ex },
    });
    await attachOfflineCard(prisma, TH, CLIENT, 7);
    expect(tx.clientConceptualization.delete).toHaveBeenCalledWith({
      where: { id: 1 },
    });
    expect(tx.clientConceptualization.update).not.toHaveBeenCalled();
  });

  it('полная концептуализация: остаётся новее, карточная переезжает на аккаунт', async () => {
    const { tx, prisma } = make({
      offlineFull: { id: 3, updatedAt: recent, data: {} },
      existingFull: { id: 4, updatedAt: old, data: {} },
    });
    await attachOfflineCard(prisma, TH, CLIENT, 7);
    expect(tx.fullConcept.delete).toHaveBeenCalledWith({ where: { id: 4 } });
    expect(tx.fullConcept.update).toHaveBeenCalledWith({
      where: { id: 3 },
      data: { clientId: CLIENT },
    });
    expect(tx.clientConceptualization.update).not.toHaveBeenCalled();
  });

  it.each([
    ['карточка новее', recent, old, 3, 4],
    ['аккаунт новее', old, recent, 4, 3],
  ])(
    'полная концептуализация, %s: главы проигравшего уходят победителю',
    async (_n, off, ex, winner, loser) => {
      const chapter = (id: number) =>
        id === 3 ? { person: { age: '3' } } : { roots: { childhood: '4' } };
      const { tx, prisma } = make({
        offlineFull: { id: 3, updatedAt: off, data: chapter(3) },
        existingFull: { id: 4, updatedAt: ex, data: chapter(4) },
      });
      await attachOfflineCard(prisma, TH, CLIENT, 7);
      expect(tx.fullConcept.update).toHaveBeenCalledWith({
        where: { id: winner, updatedAt: recent },
        data: { data: expect.any(String) },
      });
      expect(tx.fullConcept.delete).toHaveBeenCalledWith({
        where: { id: loser },
      });
    },
  );

  it('поля связи копируются в пустые, заполненные не затираются', async () => {
    const empty = make({});
    await attachOfflineCard(empty.prisma, TH, CLIENT, 7);
    expect(empty.tx.therapyRelation.update).toHaveBeenCalledWith({
      where: { id: 100 },
      data: {
        attachToId: null,
        clientAlias: 'enc:card',
        therapistMemo: 'enc:memo-card',
        therapyStartDate: '2026-02-02',
        nextSession: '2026-12-01',
        meetingDays: [1, 3],
      },
    });
    const full = make({
      target: {
        id: 100,
        clientAlias: 'enc:own',
        therapistMemo: 'enc:memo-own',
        therapyStartDate: '2025-05-05',
        nextSession: '2026-11-20',
        meetingDays: [5],
      },
    });
    await attachOfflineCard(full.prisma, TH, CLIENT, 7);
    expect(full.tx.therapyRelation.update).toHaveBeenCalledWith({
      where: { id: 100 },
      data: {
        attachToId: null,
        clientAlias: 'enc:own',
        therapistMemo: 'enc:memo-own',
        therapyStartDate: '2025-05-05',
        nextSession: '2026-11-20',
        meetingDays: [5],
      },
    });
  });

  it('attachToId: null на целевой строке ставится ДО удаления карточки', async () => {
    const m = make({});
    await attachOfflineCard(m.prisma, TH, CLIENT, 7);
    expect(m.calls.indexOf('rel.update')).toBeLessThan(
      m.calls.indexOf('rel.deleteMany'),
    );
    expect(m.calls.indexOf('rel.deleteMany')).toBeLessThan(
      m.calls.indexOf('rel.delete'),
    );
    expect(m.tx.therapyRelation.deleteMany).toHaveBeenCalledWith({
      where: { attachToId: 7 },
    });
    expect(m.tx.therapyRelation.delete).toHaveBeenCalledWith({
      where: { id: 7 },
    });
  });

  it('чужие связи, ждущие сверки с карточкой, теряют отметку ДО её удаления (S8)', async () => {
    // Код карточки мог прийти и от другого аккаунта: каскад attachToId снёс
    // бы его живую связь вместе с карточкой.
    const m = make({});
    await attachOfflineCard(m.prisma, TH, CLIENT, 7);
    expect(m.tx.therapyRelation.updateMany).toHaveBeenCalledWith({
      where: { attachToId: 7, clientId: { not: null } },
      data: { attachToId: null },
    });
    expect(m.calls.indexOf('rel.updateMany')).toBeLessThan(
      m.calls.indexOf('rel.delete'),
    );
  });

  it('код адреса карточки переезжает на связь клиента — после удаления карточки', async () => {
    // /cabinet/<urlCode>, сохранённый терапевтом, открывает подключённого
    // клиента; код уникален, поэтому запись — только когда карточки нет.
    const m = make({});
    await attachOfflineCard(m.prisma, TH, CLIENT, 7);
    expect(m.calls.lastIndexOf('rel.update')).toBeGreaterThan(
      m.calls.indexOf('rel.delete'),
    );
    expect(m.tx.therapyRelation.update).toHaveBeenLastCalledWith({
      where: { id: 100 },
      data: { urlCode: 'kdbgqafs' },
    });
  });

  it('нет карточки → false, ничего не пишется', async () => {
    const { tx, prisma } = make({ card: null });
    expect(await attachOfflineCard(prisma, TH, CLIENT, 7)).toBe(false);
    expect(tx.userTask.updateMany).not.toHaveBeenCalled();
    expect(tx.therapyRelation.delete).not.toHaveBeenCalled();
  });

  it('нет активной связи с клиентом → false, ничего не пишется', async () => {
    const { tx, prisma } = make({ target: null });
    expect(await attachOfflineCard(prisma, TH, CLIENT, 7)).toBe(false);
    expect(tx.therapistNote.updateMany).not.toHaveBeenCalled();
    expect(tx.therapyRelation.delete).not.toHaveBeenCalled();
  });
});

// Правило №4: каждая таблица с парой therapistId+clientId переезжает.
describe('attachOfflineCard: покрытие моделей схемы', () => {
  const schema = readFileSync(
    join(__dirname, '../../prisma/schema.prisma'),
    'utf8',
  );
  // Перенос отметок и концептуализаций вынесен — читаем все три файла.
  const source = [
    './therapy-invite-attach.ts',
    './guide-mark-move.ts',
    './therapy-invite-attach.concept.ts',
  ]
    .map((f) => readFileSync(join(__dirname, f), 'utf8'))
    .join('\n');
  const models = [...schema.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)]
    .filter(
      ([, , body]) =>
        /^\s+therapistId\s+BigInt\b/m.test(body) &&
        /^\s+clientId\s+BigInt\??\s/m.test(body),
    )
    .map(([, name]) => name)
    .filter((n) => n !== 'TherapyRelation');

  it('находит известные модели (проверка самого поиска)', () => {
    expect(models).toEqual(
      expect.arrayContaining([
        'TherapistNote',
        'ClientConceptualization',
        'ModeMap',
      ]),
    );
  });

  it.each(models)('%s переносится в attachOfflineCard', (model) => {
    const delegate = model[0].toLowerCase() + model.slice(1);
    expect(source).toMatch(new RegExp(`\\btx\\.${delegate}\\b`));
  });
});
