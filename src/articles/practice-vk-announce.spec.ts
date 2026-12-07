import {
  buildAnnounceText,
  PracticeVkAnnounceService,
  practiceVkConfig,
} from './practice-vk-announce';
import { vkWallPost } from '../channel/targets/vk.target';
import { ChannelHttpError } from '../channel/channel-http';
import type { PrismaService } from '../prisma/prisma.service';

jest.mock('../channel/targets/vk.target', () => ({
  ...jest.requireActual('../channel/targets/vk.target'),
  vkWallPost: jest.fn(),
}));
const wallPost = vkWallPost as jest.MockedFunction<typeof vkWallPost>;

const ENV = { PRACTICE_VK_GROUP: '-123', PRACTICE_VK_TOKEN: 'tok' };
const ARTICLE = {
  id: 7,
  slug: 'shame-schema',
  title: 'Схема стыда',
  description: 'Откуда берётся стыд и что с ним делать.',
};

function makePrisma(pending = [ARTICLE], claimedCount = 1) {
  const article = {
    findMany: jest.fn().mockResolvedValue(pending),
    updateMany: jest.fn().mockResolvedValue({ count: claimedCount }),
    update: jest.fn().mockResolvedValue({}),
  };
  return { prisma: { article } as unknown as PrismaService, article };
}

beforeEach(() => wallPost.mockReset().mockResolvedValue(undefined));

describe('practiceVkConfig', () => {
  it('без пары env — выключено', () => {
    expect(practiceVkConfig({})).toBeNull();
    expect(practiceVkConfig({ PRACTICE_VK_GROUP: '1' })).toBeNull();
  });
  it('id группы без минуса и club', () => {
    expect(practiceVkConfig(ENV)).toEqual({ groupId: '123', token: 'tok' });
  });
});

describe('buildAnnounceText', () => {
  it('заголовок, лид и ссылка на статью', () => {
    expect(buildAnnounceText(ARTICLE)).toBe(
      'Схема стыда\n\nОткуда берётся стыд и что с ним делать.\n\n' +
        'Читать на сайте: https://schemehappens.ru/articles/shame-schema',
    );
  });
  it('длинный лид обрезан по слову', () => {
    const text = buildAnnounceText({
      ...ARTICLE,
      description: 'слово '.repeat(200),
    });
    const lead = text.split('\n\n')[1];
    expect(lead.length).toBeLessThanOrEqual(401);
    expect(lead.endsWith('слово…')).toBe(true);
  });
});

describe('PracticeVkAnnounceService', () => {
  it('без env не ходит ни в БД, ни в VK', async () => {
    const { prisma, article } = makePrisma();
    await new PracticeVkAnnounceService(prisma).announcePending({});
    expect(article.findMany.mock.calls).toEqual([]);
    expect(wallPost.mock.calls).toEqual([]);
  });

  it('свежая статья без отметки — один пост и отметка', async () => {
    const { prisma, article } = makePrisma();
    await new PracticeVkAnnounceService(prisma).announcePending(ENV);
    expect(
      article.findMany.mock.calls[0][0].where.practiceVkAnnouncedAt,
    ).toBeNull();
    expect(wallPost).toHaveBeenCalledWith(
      '123',
      'tok',
      buildAnnounceText(ARTICLE),
    );
    expect(article.update.mock.calls).toEqual([]);
  });

  it('отметку уже взял другой проход — пост не уходит', async () => {
    const { prisma } = makePrisma([ARTICLE], 0);
    await new PracticeVkAnnounceService(prisma).announcePending(ENV);
    expect(wallPost.mock.calls).toEqual([]);
  });

  it('отказ VK снимает отметку для повтора', async () => {
    wallPost.mockRejectedValue(new ChannelHttpError(15, 'Access denied'));
    const { prisma, article } = makePrisma();
    await new PracticeVkAnnounceService(prisma).announcePending(ENV);
    expect(article.update).toHaveBeenCalledWith({
      where: { id: 7 },
      data: { practiceVkAnnouncedAt: null },
    });
  });

  it('таймаут оставляет отметку: дубль хуже пропуска', async () => {
    wallPost.mockRejectedValue(
      Object.assign(new Error('t'), { name: 'TimeoutError' }),
    );
    const { prisma, article } = makePrisma();
    await expect(
      new PracticeVkAnnounceService(prisma).announcePending(ENV),
    ).resolves.toBeUndefined();
    expect(article.update.mock.calls).toEqual([]);
  });
});
