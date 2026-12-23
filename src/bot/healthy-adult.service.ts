import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { HEALTHY_ADULT_PHRASES } from './healthy-adult.data';
import { prepareImport, type ImportPreparation } from './healthy-adult.import';
import { poolDaysLeft, type PostSource } from './healthy-adult.pool-rate';
import {
  blockingIssues,
  findIssues,
  issuesToReason,
  type PhraseIssue,
} from './healthy-adult.quality';

/** Остаток пула: сколько включённых фраз ещё не звучало и на сколько хватит. */
export interface HealthyAdultPoolStatus {
  enabled: number;
  unused: number;
  daysLeft: number;
}

export interface HealthyAdultPhraseRow {
  id: number;
  text: string;
  enabled: boolean;
  sortOrder: number;
}

/** Что отдаём админке (одним объектом, чтобы поля не разъезжались по методам). */
const PHRASE_FIELDS = {
  id: true,
  text: true,
  enabled: true,
  sortOrder: true,
} as const;

/**
 * Управление пулом фраз «Здорового Взрослого» (админка + чтение каналом).
 * Фразы — глобальный контент, не пользовательские данные: вне USER_DATA_TABLES
 * и шифрования (они и так публикуются в канал открыто).
 */
@Injectable()
export class HealthyAdultService {
  constructor(private readonly prisma: PrismaService) {}

  /** Полный список для админки (в порядке отображения). */
  /**
   * Весь пул с претензиями к каждой фразе — для проверки в админке. Показываем
   * и пометки ('warn'), а не только блокирующее: решает человек, а фразы,
   * заведённые ДО появления планки, никто не перепроверял.
   */
  async audit(): Promise<
    (HealthyAdultPhraseRow & { issues: PhraseIssue[] })[]
  > {
    const rows = await this.list();
    return rows
      .map((row) => ({ ...row, issues: findIssues(row.text) }))
      .filter((row) => row.issues.length > 0);
  }

  async list(): Promise<HealthyAdultPhraseRow[]> {
    return this.prisma.healthyAdultPhrase.findMany({
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      select: { id: true, text: true, enabled: true, sortOrder: true },
    });
  }

  /**
   * Тексты включённых фраз для публикации. Если таблица пуста (миграция ещё
   * не накатила сид) — фолбэк на встроенный пул, чтобы канал не замолкал.
   */
  async enabledTexts(): Promise<string[]> {
    const rows = await this.prisma.healthyAdultPhrase.findMany({
      where: { enabled: true },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      select: { text: true },
    });
    const texts = rows.map((r) => r.text);
    return texts.length > 0 ? texts : [...HEALTHY_ADULT_PHRASES];
  }

  /**
   * Выбрать фразу из пула для публикации по принципу «давно не звучала»
   * (LRU): включённые с самым старым lastPostedAt (ни разу — первыми),
   * случайно среди равных. Вышедшей фраза помечается не здесь, а по факту
   * выхода (recordPost): фраза неудачной попытки остаётся в ротации (хвост
   * волны 9). Нет включённых в БД — встроенный пул без дубля с недавними.
   */
  async pickFromPool(recentPosts: string[] = []): Promise<string | null> {
    const rows = await this.prisma.healthyAdultPhrase.findMany({
      where: { enabled: true },
      select: { id: true, text: true, lastPostedAt: true },
    });
    if (rows.length === 0) return this.pickFromBuiltin(recentPosts);

    const key = (d: Date | null) => (d ? d.getTime() : 0);
    const oldest = Math.min(...rows.map((r) => key(r.lastPostedAt)));
    const candidates = rows.filter((r) => key(r.lastPostedAt) === oldest);
    return candidates[Math.floor(Math.random() * candidates.length)].text;
  }

  private pickFromBuiltin(recentPosts: string[]): string {
    const fresh = HEALTHY_ADULT_PHRASES.filter((t) => !recentPosts.includes(t));
    const pool = fresh.length > 0 ? fresh : HEALTHY_ADULT_PHRASES;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /** Пост вышел: история (дедуп, lastPostAt) и пометка фразы пула — разом. */
  async recordPost(text: string, source: PostSource): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.healthyAdultPost.create({ data: { text, source } }),
      this.prisma.healthyAdultPhrase.updateMany({
        where: { text },
        data: { lastPostedAt: new Date() },
      }),
    ]);
  }

  /**
   * Остаток пула: сколько включённых фраз ещё ни разу не выходило в канал.
   * Пул конечен (пополняется вручную), поэтому этот остаток — то, за чем
   * владельцу надо следить, чтобы канал не начал повторяться.
   */
  async poolStatus(): Promise<HealthyAdultPoolStatus> {
    const [enabled, unused, schedule] = await Promise.all([
      this.prisma.healthyAdultPhrase.count({ where: { enabled: true } }),
      this.prisma.healthyAdultPhrase.count({
        where: { enabled: true, lastPostedAt: null },
      }),
      this.prisma.channelSchedule.findUnique({ where: { id: 1 } }),
    ]);
    // Темп публикаций — из расписания админки (строки нет — по умолчанию).
    return { enabled, unused, daysLeft: poolDaysLeft(unused, schedule) };
  }

  /** Время последней публикации (null — ещё ни одной). Для jitter-расписания. */
  async lastPostAt(): Promise<Date | null> {
    const row = await this.prisma.healthyAdultPost.findFirst({
      orderBy: { id: 'desc' },
      select: { createdAt: true },
    });
    return row?.createdAt ?? null;
  }

  /** Последние N опубликованных текстов (новые первыми). */
  async recentPostTexts(n = 10): Promise<string[]> {
    const rows = await this.prisma.healthyAdultPost.findMany({
      orderBy: { id: 'desc' },
      take: n,
      select: { text: true },
    });
    return rows.map((r) => r.text);
  }

  async create(text: string): Promise<HealthyAdultPhraseRow> {
    const issues = blockingIssues(text);
    if (issues.length) {
      throw new BadRequestException(
        `Фраза не принята: ${issuesToReason(issues)}. Пул читают и женщины — перепиши без мужского рода.`,
      );
    }
    const max = await this.prisma.healthyAdultPhrase.aggregate({
      _max: { sortOrder: true },
    });
    return this.prisma.healthyAdultPhrase.create({
      data: { text: text.trim(), sortOrder: (max._max.sortOrder ?? -1) + 1 },
      select: { id: true, text: true, enabled: true, sortOrder: true },
    });
  }

  /**
   * Добавить пачку фраз из админки. Дубли и повторы зачинов отсекаются
   * (prepareImport), поэтому возвращаем отчёт — сколько доехало и что
   * пропущено: «вставил 20, появилось 14» без объяснения выглядит как баг.
   */
  async importMany(raw: string): Promise<{
    created: HealthyAdultPhraseRow[];
    report: ImportPreparation;
  }> {
    const existing = await this.prisma.healthyAdultPhrase.findMany({
      select: { text: true },
    });
    const report = prepareImport(
      raw,
      existing.map((r) => r.text),
    );
    // Проверка качества — после дублей: одинаковые правила с гейтами
    // репозитория, но пул живёт в БД и мимо них проходит (реальный пропуск
    // 2026-08 — фраза с мужским родом во всём тексте доехала до прода).
    const kept: string[] = [];
    for (const text of report.accepted) {
      const issues = blockingIssues(text);
      if (issues.length)
        report.rejected.push({ text, reason: issuesToReason(issues) });
      else kept.push(text);
    }
    report.accepted = kept;

    if (report.accepted.length === 0) return { created: [], report };

    const max = await this.prisma.healthyAdultPhrase.aggregate({
      _max: { sortOrder: true },
    });
    let sortOrder = (max._max.sortOrder ?? -1) + 1;
    const created = await this.prisma.healthyAdultPhrase.createManyAndReturn({
      data: report.accepted.map((text) => ({ text, sortOrder: sortOrder++ })),
      select: PHRASE_FIELDS,
    });
    return { created, report };
  }

  async update(
    id: number,
    patch: { text?: string; enabled?: boolean },
  ): Promise<HealthyAdultPhraseRow> {
    await this.ensureExists(id);
    if (patch.text !== undefined) {
      const issues = blockingIssues(patch.text);
      if (issues.length) {
        throw new BadRequestException(
          `Фраза не принята: ${issuesToReason(issues)}. Пул читают и женщины — перепиши без мужского рода.`,
        );
      }
    }
    return this.prisma.healthyAdultPhrase.update({
      where: { id },
      data: {
        ...(patch.text !== undefined ? { text: patch.text.trim() } : {}),
        ...(patch.enabled !== undefined ? { enabled: patch.enabled } : {}),
      },
      select: { id: true, text: true, enabled: true, sortOrder: true },
    });
  }

  async remove(id: number): Promise<{ ok: true }> {
    await this.ensureExists(id);
    await this.prisma.healthyAdultPhrase.delete({ where: { id } });
    return { ok: true };
  }

  private async ensureExists(id: number): Promise<void> {
    const row = await this.prisma.healthyAdultPhrase.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!row) throw new NotFoundException('Фраза не найдена');
  }
}
