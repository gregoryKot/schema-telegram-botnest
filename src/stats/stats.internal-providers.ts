// Провайдеры только внутри StatsModule: суб-агрегаты ProductMetricsService и
// блоки отчёта /stats (StatsReportService). Вынесены из stats.module.ts, чтобы
// новый блок метрик не раздувал модуль сверх потолка размера (правило №10).
// Оба списка отсортированы: две ветки, добавившие по блоку, вставляют строки в
// разные места, а не в общий хвост (правило №13).
import { AccountLinkMetricsService } from '../bot/account-link-metrics.service';
import { AuthHealthMetricsService } from '../bot/auth-health-metrics.service';
import { BookingRetentionMetricsService } from '../bot/booking-retention-metrics.service';
import { CaseMetricsService } from '../bot/case-metrics.service';
import { ClientErrorMetricsService } from '../bot/client-error-metrics.service';
import { ConceptGraphMetricsService } from '../bot/concept-graph-metrics.service';
import { DataExportMetricsService } from '../bot/data-export-metrics.service';
import { EntryDeleteMetricsService } from '../bot/entry-delete-metrics.service';
import { GameMetricsService } from '../bot/game-metrics.service';
import { GuideReferenceMetricsService } from '../bot/guide-reference-metrics.service';
import { IntroLeadMetricsService } from '../bot/intro-lead-metrics.service';
import { TherapyInviteMetricsService } from '../bot/therapy-invite-metrics.service';
import { ClientBookingMetricsService } from '../bot/client-booking-metrics.service';
import { TherapyNudgeMetricsService } from '../bot/therapy-nudge-metrics.service';
import { LoginTicketMetricsService } from '../bot/login-ticket-metrics.service';
import { ModeCardMetricsService } from '../bot/mode-card-metrics.service';
import { ModeDiaryMetricsService } from '../bot/mode-diary-metrics.service';
import { MoneyMetricsService } from '../bot/money-metrics.service';
import { NotifyQueueMetricsService } from '../bot/notify-queue-metrics.service';
import { PushMetricsService } from '../bot/push-metrics.service';
import { TherapistExitMetricsService } from '../bot/therapist-exit-metrics.service';
import { PhraseCheckMetricsService } from '../bot/phrase-check-metrics.service';
import { PlanMetricsService } from '../bot/plan-metrics.service';
import { PathMetricsService } from '../bot/path-metrics.service';
import { TaskAssignMetricsService } from '../bot/task-assign-metrics.service';
import { SearchMetricsService } from '../bot/search-metrics.service';
import { PlusMetricsService } from '../bot/plus-metrics.service';
import { PracticeLinkMetricsService } from '../bot/practice-link-metrics.service';
import { LinksPageMetricsService } from '../bot/links-page-metrics.service';
import { PracticeMetricsService } from '../bot/practice-metrics.service';
import { DiaryJumpMetricsService } from '../bot/diary-jump-metrics.service';
import { ProfilePatternMetricsService } from '../bot/profile-pattern-metrics.service';
import { QuizMetricsService } from '../bot/quiz-metrics.service';
import { ScreenMetricsService } from '../bot/screen-metrics.service';
import { ScreenShareMetricsService } from '../bot/screen-share-metrics.service';
import { FormerClientsMetricsService } from '../bot/former-clients-metrics.service';
import { SessionCurrencyMetricsService } from '../bot/session-currency-metrics.service';
import { SignupSourceMetricsService } from '../bot/signup-source-metrics.service';
import { SiteInstallMetricsService } from '../bot/site-install-metrics.service';
import { WarmWordsMetricsService } from '../bot/warm-words-metrics.service';

export const INTERNAL_PROVIDERS = [
  AccountLinkMetricsService,
  AuthHealthMetricsService,
  BookingRetentionMetricsService,
  CaseMetricsService,
  ClientErrorMetricsService,
  ConceptGraphMetricsService,
  DataExportMetricsService,
  EntryDeleteMetricsService,
  GameMetricsService,
  GuideReferenceMetricsService,
  IntroLeadMetricsService,
  TherapyNudgeMetricsService,
  TherapyInviteMetricsService,
  ClientBookingMetricsService,
  LoginTicketMetricsService,
  ModeCardMetricsService,
  ModeDiaryMetricsService,
  MoneyMetricsService,
  NotifyQueueMetricsService,
  PushMetricsService,
  TherapistExitMetricsService,
  PhraseCheckMetricsService,
  PlanMetricsService,
  PathMetricsService,
  TaskAssignMetricsService,
  SearchMetricsService,
  PlusMetricsService,
  PracticeLinkMetricsService,
  LinksPageMetricsService,
  PracticeMetricsService,
  ProfilePatternMetricsService,
  DiaryJumpMetricsService,
  QuizMetricsService,
  ScreenMetricsService,
  ScreenShareMetricsService,
  FormerClientsMetricsService,
  SessionCurrencyMetricsService,
  SignupSourceMetricsService,
  SiteInstallMetricsService,
  WarmWordsMetricsService,
];
