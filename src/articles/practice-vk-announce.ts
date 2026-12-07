// Анонс новой статьи сайта на стену VK-сообщества практики (не канал ЗВ).
// Одна статья — один пост: отметка Article.practiceVkAnnouncedAt ставится
// атомарно до отправки; отказ VK её снимает — повтор при следующей публикации/старте.
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { vkGroupId, vkWallPost } from '../channel/targets/vk.target';
import { ChannelHttpError, describeHttpError } from '../channel/channel-http';
import { SITE_URL } from './article-seo.render';

export const PRACTICE_VK_GROUP_ENV = 'PRACTICE_VK_GROUP';
export const PRACTICE_VK_TOKEN_ENV = 'PRACTICE_VK_TOKEN';
/** Старше — не анонсируем: ключ внесли поздно, архив на стену не льём. */
const FRESH_DAYS = 14;
/** Не больше постов за один проход: пачка статей из сида не заливает стену. */
const PER_RUN = 3;
const LEAD_MAX = 400;

type Env = Record<string, string | undefined>;

// process.env[...] явно: гейт check-env-registry видит чтение только так.
export function practiceVkConfig(
  env?: Env,
): { groupId: string; token: string } | null {
  const group = env
    ? env[PRACTICE_VK_GROUP_ENV]
    : process.env[PRACTICE_VK_GROUP_ENV];
  const rawToken = env
    ? env[PRACTICE_VK_TOKEN_ENV]
    : process.env[PRACTICE_VK_TOKEN_ENV];
  const groupId = vkGroupId(group);
  const token = rawToken?.trim();
  return groupId && token ? { groupId, token } : null;
}

/** Обрезка лида по слову, чтобы пост не обрывался посреди слова. */
function lead(text: string): string {
  const t = text.trim().replace(/\s+/g, ' ');
  if (t.length <= LEAD_MAX) return t;
  const cut = t.slice(0, LEAD_MAX);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:—-]+$/, '')}…`;
}

export function buildAnnounceText(a: {
  title: string;
  description: string;
  slug: string;
}): string {
  return [
    a.title.trim(),
    lead(a.description),
    `Читать на сайте: ${SITE_URL}/articles/${a.slug}`,
  ].join('\n\n');
}

@Injectable()
export class PracticeVkAnnounceService {
  private readonly logger = new Logger(PracticeVkAnnounceService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Анонсирует свежие статьи без отметки. Не бросает. */
  async announcePending(env?: Env): Promise<void> {
    const cfg = practiceVkConfig(env);
    if (!cfg) {
      this.logger.log(
        `Анонс статей в VK практики выключен: нет ${PRACTICE_VK_GROUP_ENV}/${PRACTICE_VK_TOKEN_ENV}`,
      );
      return;
    }
    try {
      const since = new Date(Date.now() - FRESH_DAYS * 86_400_000);
      const pending = await this.prisma.article.findMany({
        where: { practiceVkAnnouncedAt: null, createdAt: { gte: since } },
        orderBy: { createdAt: 'asc' },
        take: PER_RUN,
        select: { id: true, slug: true, title: true, description: true },
      });
      for (const a of pending) await this.announceOne(a, cfg);
    } catch (e) {
      this.logger.error(`Анонс статей в VK практики: ${String(e)}`);
    }
  }

  private async announceOne(
    a: { id: number; slug: string; title: string; description: string },
    cfg: { groupId: string; token: string },
  ): Promise<void> {
    // Захват отметки до отправки: второй инстанс или повтор пост не задвоит.
    const claimed = await this.prisma.article.updateMany({
      where: { id: a.id, practiceVkAnnouncedAt: null },
      data: { practiceVkAnnouncedAt: new Date() },
    });
    if (claimed.count !== 1) return;
    try {
      await vkWallPost(cfg.groupId, cfg.token, buildAnnounceText(a));
      this.logger.log(`Статья ${a.slug} анонсирована в VK практики`);
    } catch (e) {
      // Отказ VK — пост точно не вышел, отметку снимаем. Таймаут — мог выйти: дубль хуже пропуска.
      if (e instanceof ChannelHttpError)
        await this.prisma.article.update({
          where: { id: a.id },
          data: { practiceVkAnnouncedAt: null },
        });
      this.logger.error(
        `Анонс статьи ${a.slug} в VK практики не ушёл: ${describeHttpError(e)}`,
      );
    }
  }
}
