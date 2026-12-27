// Сборка отчёта /stats без DI-контейнера: сервисы метрик, каждый с одной
// зависимостью — PrismaService. Потребителей два — test/raw-sql-live-stats.e2e-spec.ts
// (правило №18) и замер планов test/perf. Вторая копия конструктора разъехалась
// бы с первой на следующем же сервисе метрик, и замер перестал бы мерить то, что
// шлёт прод. AppModule целиком тут не поднимается: вместе с ним поднялись бы
// кроны, а их тик посреди сценария добавил бы в замер чужие запросы.
import { PrismaService } from '../../src/prisma/prisma.service';
import { StatsReportService } from '../../src/stats/stats-report.service';
import { ProductMetricsService } from '../../src/stats/bot.product-metrics.service';
import { QuizMetricsService } from '../../src/stats/quiz-metrics.service';
import { PracticeLinkMetricsService } from '../../src/stats/practice-link-metrics.service';
import { PracticeMetricsService } from '../../src/stats/practice-metrics.service';
import { CaseMetricsService } from '../../src/stats/case-metrics.service';
import { LinksPageMetricsService } from '../../src/stats/links-page-metrics.service';
import { ModeCardMetricsService } from '../../src/stats/mode-card-metrics.service';
import { ModeDiaryMetricsService } from '../../src/stats/mode-diary-metrics.service';
import { WarmWordsMetricsService } from '../../src/stats/warm-words-metrics.service';
import { PhraseCheckMetricsService } from '../../src/stats/phrase-check-metrics.service';
import { EntryDeleteMetricsService } from '../../src/stats/entry-delete-metrics.service';
import { AccountLinkMetricsService } from '../../src/stats/account-link-metrics.service';
import { PlusMetricsService } from '../../src/stats/plus-metrics.service';
import { SiteInstallMetricsService } from '../../src/stats/site-install-metrics.service';
import { ScreenMetricsService } from '../../src/stats/screen-metrics.service';
import { DiaryJumpMetricsService } from '../../src/stats/diary-jump-metrics.service';
import { ClientRoadMetricsService } from '../../src/stats/client-road-metrics.service';
import { ProfilePatternMetricsService } from '../../src/stats/profile-pattern-metrics.service';
import { ConceptGraphMetricsService } from '../../src/stats/concept-graph-metrics.service';
import { ScreenShareMetricsService } from '../../src/stats/screen-share-metrics.service';
import { FormerClientsMetricsService } from '../../src/stats/former-clients-metrics.service';
import { GuideReferenceMetricsService } from '../../src/stats/guide-reference-metrics.service';
import { PlanMetricsService } from '../../src/stats/plan-metrics.service';
import { PathMetricsService } from '../../src/stats/path-metrics.service';
import { TaskAssignMetricsService } from '../../src/stats/task-assign-metrics.service';
import { SearchMetricsService } from '../../src/stats/search-metrics.service';
import { AuthHealthMetricsService } from '../../src/stats/auth-health-metrics.service';
import { LoginTicketMetricsService } from '../../src/stats/login-ticket-metrics.service';
import { ClientErrorMetricsService } from '../../src/stats/client-error-metrics.service';
import { MoneyMetricsService } from '../../src/stats/money-metrics.service';
import { SessionCurrencyMetricsService } from '../../src/stats/session-currency-metrics.service';
import { SignupSourceMetricsService } from '../../src/stats/signup-source-metrics.service';
import { GameMetricsService } from '../../src/stats/game-metrics.service';
import { DataExportMetricsService } from '../../src/stats/data-export-metrics.service';
import { SheetMetricsService } from '../../src/stats/sheet-metrics.service';
import { BookingRetentionMetricsService } from '../../src/stats/booking-retention-metrics.service';
import { IntroLeadMetricsService } from '../../src/stats/intro-lead-metrics.service';
import { TherapyNudgeMetricsService } from '../../src/stats/therapy-nudge-metrics.service';
import { TherapyInviteMetricsService } from '../../src/stats/therapy-invite-metrics.service';
import { ClientBookingMetricsService } from '../../src/stats/client-booking-metrics.service';
import { NotifyQueueMetricsService } from '../../src/stats/notify-queue-metrics.service';
import { TherapistExitMetricsService } from '../../src/stats/therapist-exit-metrics.service';
import { CrawlerMetricsService } from '../../src/stats/crawler-metrics.service';
import { SearchEnginesMetricsService } from '../../src/stats/search-engines-metrics.service';
import { PushMetricsService } from '../../src/stats/push-metrics.service';

/** Продуктовый блок /stats (второе сообщение команды). */
export function buildStatsReport(prisma: PrismaService): StatsReportService {
  const product = new ProductMetricsService(
    prisma,
    new QuizMetricsService(prisma),
    new PracticeLinkMetricsService(prisma),
    new PracticeMetricsService(prisma),
    new CaseMetricsService(prisma),
    new LinksPageMetricsService(prisma),
  );
  return new StatsReportService(
    product,
    new ModeCardMetricsService(prisma),
    new ModeDiaryMetricsService(prisma),
    new WarmWordsMetricsService(prisma),
    new PhraseCheckMetricsService(prisma),
    new EntryDeleteMetricsService(prisma),
    new AccountLinkMetricsService(prisma),
    new PlusMetricsService(prisma),
    new SiteInstallMetricsService(prisma),
    new ScreenMetricsService(prisma),
    new ProfilePatternMetricsService(prisma),
    new ConceptGraphMetricsService(prisma),
    new ScreenShareMetricsService(prisma),
    new FormerClientsMetricsService(prisma),
    new GuideReferenceMetricsService(prisma),
    new PlanMetricsService(prisma),
    new PathMetricsService(prisma),
    new TaskAssignMetricsService(prisma),
    new SearchMetricsService(prisma),
    new AuthHealthMetricsService(prisma),
    new LoginTicketMetricsService(prisma),
    new ClientErrorMetricsService(prisma),
    new MoneyMetricsService(prisma),
    new SessionCurrencyMetricsService(prisma),
    new SignupSourceMetricsService(prisma),
    new GameMetricsService(prisma),
    new DataExportMetricsService(prisma),
    new SheetMetricsService(prisma),
    new BookingRetentionMetricsService(prisma),
    new IntroLeadMetricsService(prisma),
    new TherapyNudgeMetricsService(prisma),
    new TherapyInviteMetricsService(prisma),
    new ClientBookingMetricsService(prisma),
    new NotifyQueueMetricsService(prisma),
    new TherapistExitMetricsService(prisma),
    new CrawlerMetricsService(prisma),
    new SearchEnginesMetricsService(prisma),
    new PushMetricsService(prisma),
    new DiaryJumpMetricsService(prisma),
    new ClientRoadMetricsService(prisma),
  );
}
