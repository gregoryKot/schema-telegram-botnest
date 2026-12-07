import {
  Injectable,
  NotFoundException,
  OnModuleInit,
  Logger,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { syncArticleSeed } from './articles.seed-sync';
import type { ArticleDto } from './article.dto';
import { IndexNowService } from '../indexnow/indexnow.service';
import { SITE_URL } from './article-seo.render';
import { PracticeVkAnnounceService } from './practice-vk-announce';

/** Что пинговать в IndexNow при правке статьи: сама статья и список. */
export const articleUrls = (...slugs: string[]): string[] => [
  ...new Set(slugs.map((s) => `${SITE_URL}/articles/${s}`)),
  `${SITE_URL}/articles`,
];

// Бамп вместе с правкой articles.seed.ts; пару «версия, хеш» сверяет articles.seed.lock.spec.ts.
export const SEED_VERSION = '25';

/** CRUD for blog articles. Public reads, admin-only writes. */
@Injectable()
export class ArticlesService implements OnModuleInit {
  private readonly logger = new Logger(ArticlesService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly indexNow?: IndexNowService,
    @Optional() private readonly practiceVk?: PracticeVkAnnounceService,
  ) {}

  // Сид по SEED_VERSION; правленые и созданные админом статьи не трогает (articles.seed-sync.ts).
  async onModuleInit() {
    const changed = await syncArticleSeed(
      this.prisma,
      SEED_VERSION,
      this.logger,
    );
    if (changed.length) this.indexNow?.notify(articleUrls(...changed));
    void this.practiceVk?.announcePending(); // новые статьи сида — на стену VK практики
  }

  async list() {
    return this.prisma.article.findMany({
      orderBy: { date: 'desc' },
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        date: true,
        updatedAt: true,
        readMin: true,
        diagramKey: true,
      },
    });
  }

  async findBySlug(slug: string) {
    const article = await this.prisma.article.findUnique({ where: { slug } });
    if (!article) throw new NotFoundException('Article not found');
    return article;
  }

  async adminList() {
    return this.prisma.article.findMany({ orderBy: { date: 'desc' } });
  }

  async create(dto: ArticleDto) {
    const created = await this.prisma.article.create({
      data: { ...dto, date: new Date(dto.date) },
    });
    this.indexNow?.notify(articleUrls(created.slug));
    void this.practiceVk?.announcePending();
    return created;
  }

  async update(id: number, dto: Partial<ArticleDto>) {
    const article = await this.prisma.article.findUnique({ where: { id } });
    if (!article) throw new NotFoundException('Article not found');
    const updated = await this.prisma.article.update({
      where: { id },
      data: { ...dto, ...(dto.date ? { date: new Date(dto.date) } : {}) },
    });
    this.indexNow?.notify(articleUrls(article.slug, updated.slug));
    return updated;
  }

  async remove(id: number) {
    const article = await this.prisma.article.findUnique({ where: { id } });
    if (!article) throw new NotFoundException('Article not found');
    await this.prisma.article.delete({ where: { id } });
    // Протокол принимает и удалённые адреса: поисковик увидит 404 раньше.
    this.indexNow?.notify(articleUrls(article.slug));
    return { ok: true };
  }
}
