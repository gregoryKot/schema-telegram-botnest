// Повторные value_recap, welcome_back и weekly_repeat встают в очередь по
// ответам hasPending/lastSentAt. Ответ здесь не подставлен: фейк применяет where.
import { NotificationService } from './notification.service';
import { createFakeTable } from '../test-support/fake-prisma.spec-helper';

const USER = 1n;
const TYPE = 'weekly_repeat';
const EARLIER = new Date('2026-07-01T18:00:00Z');
const LATER = new Date('2026-07-08T18:00:00Z');
const NEWEST = new Date('2026-07-15T18:00:00Z');

let nextId = 1;
const row = (over: Record<string, unknown> = {}) => ({
  id: nextId++,
  userId: USER,
  type: TYPE,
  sentAt: null as Date | null,
  cancelledAt: null as Date | null,
  ...over,
});

const service = (rows: ReturnType<typeof row>[]) =>
  new NotificationService({
    scheduledNotification: createFakeTable(rows),
  } as never);

// Строки, не относящиеся к вопросу «ждёт ли weekly_repeat этого человека».
const history = () => [
  row({ sentAt: EARLIER }),
  row({ cancelledAt: EARLIER }),
  row({ userId: 2n }),
  row({ type: 'welcome_back' }),
];

describe('NotificationService.hasPending', () => {
  it('отправленные, снятые и чужие строки не считаются ждущими', async () => {
    expect(await service(history()).hasPending(USER, TYPE)).toBe(false);
  });

  it('неотправленная и не снятая — ждёт', async () => {
    const svc = service([...history(), row()]);
    expect(await svc.hasPending(USER, TYPE)).toBe(true);
  });
});

describe('NotificationService.lastSentAt', () => {
  it('ничего не отправлялось → null', async () => {
    const svc = service([row(), row({ cancelledAt: EARLIER })]);
    expect(await svc.lastSentAt(USER, TYPE)).toBeNull();
  });

  it('самая поздняя отправка своего типа; ждущая строка её не заслоняет', async () => {
    const svc = service([
      row({ sentAt: EARLIER }),
      row({ sentAt: LATER }),
      row(),
      row({ userId: 2n, sentAt: NEWEST }),
      row({ type: 'welcome_back', sentAt: NEWEST }),
    ]);
    expect(await svc.lastSentAt(USER, TYPE)).toEqual(LATER);
  });
});
