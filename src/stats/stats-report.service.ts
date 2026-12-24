import { Injectable, Logger } from '@nestjs/common';
import { ProductMetricsService } from './bot.product-metrics.service';
import { ModeCardMetricsService } from '../bot/mode-card-metrics.service';
import { ModeDiaryMetricsService } from '../bot/mode-diary-metrics.service';
import { WarmWordsMetricsService } from '../bot/warm-words-metrics.service';
import { PhraseCheckMetricsService } from '../bot/phrase-check-metrics.service';
import { EntryDeleteMetricsService } from '../bot/entry-delete-metrics.service';
import { AccountLinkMetricsService } from '../bot/account-link-metrics.service';
import { SignupSourceMetricsService } from '../bot/signup-source-metrics.service';
import { PlusMetricsService } from '../bot/plus-metrics.service';
import { SiteInstallMetricsService } from '../bot/site-install-metrics.service';
import { ScreenMetricsService } from '../bot/screen-metrics.service';
import { DiaryJumpMetricsService } from '../bot/diary-jump-metrics.service';
import { ProfilePatternMetricsService } from '../bot/profile-pattern-metrics.service';
import { ConceptGraphMetricsService } from '../bot/concept-graph-metrics.service';
import { ScreenShareMetricsService } from '../bot/screen-share-metrics.service';
import { FormerClientsMetricsService } from '../bot/former-clients-metrics.service';
import { GuideReferenceMetricsService } from '../bot/guide-reference-metrics.service';
import { PlanMetricsService } from '../bot/plan-metrics.service';
import { PathMetricsService } from '../bot/path-metrics.service';
import { TaskAssignMetricsService } from '../bot/task-assign-metrics.service';
import { SearchMetricsService } from '../bot/search-metrics.service';
import { AuthHealthMetricsService } from '../bot/auth-health-metrics.service';
import { LoginTicketMetricsService } from '../bot/login-ticket-metrics.service';
import { ClientErrorMetricsService } from '../bot/client-error-metrics.service';
import { NotifyQueueMetricsService } from '../bot/notify-queue-metrics.service';
import { MoneyMetricsService } from '../bot/money-metrics.service';
import { SessionCurrencyMetricsService } from '../bot/session-currency-metrics.service';
import { GameMetricsService } from '../bot/game-metrics.service';
import { DataExportMetricsService } from '../bot/data-export-metrics.service';
import { BookingRetentionMetricsService } from '../bot/booking-retention-metrics.service';
import { IntroLeadMetricsService } from '../bot/intro-lead-metrics.service';
import { TherapyInviteMetricsService } from '../bot/therapy-invite-metrics.service';
import { ClientBookingMetricsService } from '../bot/client-booking-metrics.service';
import { TherapyNudgeMetricsService } from '../bot/therapy-nudge-metrics.service';
import { TherapistExitMetricsService } from '../bot/therapist-exit-metrics.service';
import { CrawlerMetricsService } from './crawler-metrics.service';
import { SearchEnginesMetricsService } from './search-engines-metrics.service';
import { PushMetricsService } from '../bot/push-metrics.service';
import { statsBlocks } from '../bot/stats-report.blocks';
import { findStatsSection } from '../bot/stats-sections';
import { infraBlocks } from '../bot/stats-infra-blocks';
import { settleBlocks } from '../bot/stats-settle';

// Склейка отчёта /stats (№10); поля конструктора открыты — их берёт список
// блоков (stats-report.blocks.ts). Блок упал — строка-заглушка (stats-settle.ts).
@Injectable()
export class StatsReportService {
  private readonly logger = new Logger(StatsReportService.name);

  constructor(
    readonly product: ProductMetricsService,
    readonly modeCard: ModeCardMetricsService,
    readonly modeDiary: ModeDiaryMetricsService,
    readonly warmWords: WarmWordsMetricsService,
    readonly phraseChecks: PhraseCheckMetricsService,
    readonly entryDelete: EntryDeleteMetricsService,
    readonly accountLink: AccountLinkMetricsService,
    readonly plus: PlusMetricsService,
    readonly siteInstall: SiteInstallMetricsService,
    readonly screen: ScreenMetricsService,
    readonly profilePattern: ProfilePatternMetricsService,
    readonly conceptGraph: ConceptGraphMetricsService,
    readonly screenShare: ScreenShareMetricsService,
    readonly formerClients: FormerClientsMetricsService,
    readonly guideReference: GuideReferenceMetricsService,
    readonly plan: PlanMetricsService,
    readonly path: PathMetricsService,
    readonly taskAssign: TaskAssignMetricsService,
    readonly search: SearchMetricsService,
    readonly authHealth: AuthHealthMetricsService,
    readonly loginTicket: LoginTicketMetricsService,
    readonly clientErrors: ClientErrorMetricsService,
    readonly money: MoneyMetricsService,
    readonly sessionCurrency: SessionCurrencyMetricsService,
    readonly signupSource: SignupSourceMetricsService,
    readonly game: GameMetricsService,
    readonly dataExport: DataExportMetricsService,
    readonly bookingRetention: BookingRetentionMetricsService,
    readonly introLeads: IntroLeadMetricsService,
    readonly therapyNudge: TherapyNudgeMetricsService,
    readonly therapyInvites: TherapyInviteMetricsService,
    readonly clientBooking: ClientBookingMetricsService,
    readonly notifyQueue: NotifyQueueMetricsService,
    readonly therapistExit: TherapistExitMetricsService,
    readonly crawlers: CrawlerMetricsService,
    readonly searchEngines: SearchEnginesMetricsService,
    readonly push: PushMetricsService,
    readonly diaryJump: DiaryJumpMetricsService,
  ) {}

  /** Имена блоков — для сверки с разделами (stats-sections.spec). */
  blockNames(): string[] {
    return statsBlocks(this).map((b) => b.name);
  }

  /** Продуктовые блоки в порядке отчёта (список — stats-report.blocks.ts). */
  private runs(only?: Set<string>) {
    return statsBlocks(this)
      .filter((b) => !only || only.has(b.name))
      .map((b) => ({ name: b.name, run: () => b.svc.render() }));
  }

  /** Полный отчёт (`/stats all`, perf, live-спек). */
  async render(): Promise<string> {
    const parts = await settleBlocks(
      [...this.runs(), ...infraBlocks(this.plan)],
      this.logger,
    );
    return parts.join('\n\n');
  }

  /** Раздел /stats: заголовок + его продуктовые блоки. Инфра-блоки и запас
   * фраз для «system» добавляет stats-messages.ts. */
  async renderSection(id: string): Promise<string> {
    const section = findStatsSection(id);
    if (!section) throw new Error(`Нет раздела /stats «${id}»`);
    const parts = await settleBlocks(
      this.runs(new Set(section.blocks)),
      this.logger,
    );
    return [`<b>${section.title}</b>`, ...parts].join('\n\n');
  }
}
