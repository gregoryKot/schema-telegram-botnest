// «Сказать это себе» после каждого переоткрытия писало новую строку, а после
// дневника со своим ответом один случай считался дважды: шаг пути закрывался даром.
import { createFakeTable } from '../test-support/fake-prisma.spec-helper';
import { loadPathFacts } from './journey-path-facts';
import { SelfAnswerService } from './self-answer.service';

const USER = 7n;
const CRITIC = { text: 'Сейчас тяжело.', modeId: 'punitive_critic' };

function setup(diary: { modeId: string; createdAt: Date }[] = []) {
  const answers = createFakeTable([], {
    defaults: () => ({ createdAt: new Date() }),
  });
  const zero = { count: jest.fn().mockResolvedValue(0) };
  const prisma = {
    user: createFakeTable([{ id: USER, notifyTimezone: 'Europe/Moscow' }]),
    userSelfAnswer: answers,
    modeDiaryEntry: {
      count: jest.fn().mockResolvedValue(diary.length),
      findMany: jest.fn().mockResolvedValue(diary),
    },
    userModeNote: zero,
    userPhraseCheck: zero,
    userHardDayPlan: zero,
  } as never;
  return {
    service: new SelfAnswerService(prisma),
    rows: answers._rows,
    counted: async () => (await loadPathFacts(prisma, USER)).selfAnswers,
  };
}

const at = (iso: string) => jest.setSystemTime(new Date(iso));

describe('SelfAnswerService: один раз за день', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('та же фраза в тот же день — одна запись; новая часть или текст — своя', async () => {
    const { service, rows, counted } = setup();
    at('2026-12-28T09:00:00Z');
    const first = await service.createSelfAnswer(USER, CRITIC);
    at('2026-12-28T15:00:00Z');
    const again = await service.createSelfAnswer(USER, CRITIC);
    expect(again.id).toBe(first.id);
    expect(await counted()).toBe(1);
    await service.createSelfAnswer(USER, { text: 'Я рядом.' });
    await service.createSelfAnswer(USER, {
      ...CRITIC,
      modeId: 'vulnerable_child',
    });
    expect(rows).toHaveLength(3);
  });

  it('день — по поясу пользователя: после полуночи в Москве это новый ответ', async () => {
    const { service, rows } = setup();
    at('2026-12-28T20:30:00Z'); // 23:30 в Москве
    await service.createSelfAnswer(USER, CRITIC);
    at('2026-12-28T21:30:00Z'); // 00:30 следующего дня
    await service.createSelfAnswer(USER, CRITIC);
    expect(rows).toHaveLength(2);
  });

  it.each(['punitive_critic', 'vulnerable_child'])(
    '%s: уже ответили в дневнике в этот день — случай один; назавтра — новый',
    async (modeId) => {
      const CRITIC = { text: 'Сейчас тяжело.', modeId };
      const { service, counted } = setup([
        { modeId, createdAt: new Date('2026-12-28T09:00:00Z') },
      ]);
      at('2026-12-28T09:05:00Z');
      await service.createSelfAnswer(USER, CRITIC);
      expect(await counted()).toBe(1);
      at('2026-12-29T09:00:00Z');
      await service.createSelfAnswer(USER, CRITIC);
      expect(await counted()).toBe(2);
    },
  );
});
