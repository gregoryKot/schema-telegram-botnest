import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Inject,
  Optional,
  Logger,
} from '@nestjs/common';
import { Telegraf, Context } from 'telegraf';
import { TELEGRAF_BOT } from './telegram.constants';
import { BotService } from '../bot/bot.service';
import { BotAnalyticsService } from '../bot/bot.analytics.service';
import { AccountService } from '../bot/account.service';
import { PairsService } from '../bot/pairs.service';
import { PracticesService } from '../bot/practices.service';
import { NotificationService } from '../notification/notification.service';
import { AnalyticsService } from '../analytics/analytics.service';
import { type PairStartDeps } from './telegram.pair-start';
import { buildWelcomeKeyboard } from './telegram.keyboards';
// Ре-экспорт: telegram.notify-actions.service импортирует клавиатуру отсюда.
export { buildWelcomeKeyboard };
import { TelegramLinkService } from './telegram.link.service';
import { setupBotMenu } from './telegram.menu-setup';
import { adminChat, sendAdminDm } from './admin-notify';
import { BotLauncher } from './telegram.launch';
import { resolveForm } from './telegram.reply-helpers';
import { registerFreeText } from './telegram.free-text';
import { registerStartCommand } from './telegram.start-command';
import { registerInfoCommands } from './telegram.info-commands';
import { registerConsentActions } from './telegram.consent-actions';
import { registerReminderActions } from './telegram.reminder-actions';

export { WELCOME_TEXT } from './telegram.consent-text';

@Injectable()
export class TelegramService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelegramService.name);
  private readonly shutdown = new AbortController(); // гасит ретраи меню

  constructor(
    @Inject(TELEGRAF_BOT)
    @Optional()
    private readonly bot: Telegraf<Context> | null,
    private readonly botService: BotService,
    private readonly analyticsService: BotAnalyticsService,
    private readonly accountService: AccountService,
    private readonly pairsService: PairsService,
    private readonly practicesService: PracticesService,
    private readonly notificationService: NotificationService,
    private readonly analyticsEvents: AnalyticsService,
    private readonly linkService: TelegramLinkService,
  ) {}

  private launcher: BotLauncher | undefined;
  // Pending pair codes for users who need to accept consent first (in-memory, 15 min TTL)
  private pairDeps(): PairStartDeps {
    return {
      botService: this.botService,
      pairsService: this.pairsService,
      accountService: this.accountService,
      pending: this.pendingPairCodes,
      now: () => Date.now(),
    };
  }

  private snoozeDeps() {
    const { accountService, botService, notificationService } = this;
    const analytics = this.analyticsEvents;
    return { accountService, botService, notificationService, analytics };
  }

  /** Форма обращения по сырому telegramId — привязка общего помощника. */
  private form(rawId: number | undefined) {
    return resolveForm(this.accountService, this.botService, rawId);
  }

  private readonly pendingPairCodes = new Map<
    number,
    { code: string; expiresAt: number }
  >();

  onModuleInit() {
    if (!this.bot) {
      this.logger.warn('BOT_TOKEN not provided — bot will not start.');
      return;
    }

    // Раз в 30 мин чистим просроченные pair-коды тех, кто не дошёл до согласия.
    setInterval(() => {
      const now = Date.now();
      for (const [uid, entry] of this.pendingPairCodes) {
        if (entry.expiresAt < now) this.pendingPairCodes.delete(uid);
      }
    }, 30 * 60_000).unref();

    this.launcher = new BotLauncher(this.bot, this.logger);

    const redirectUsername = process.env.BOT_REDIRECT_USERNAME;
    if (redirectUsername) {
      const redirectText = `Бот переехал! Открывай @${redirectUsername}`;
      this.bot.on('message', async (ctx) => {
        await ctx.reply(redirectText).catch(() => null);
      });
      this.bot.on('callback_query', async (ctx) => {
        await ctx
          .answerCbQuery(redirectText, { show_alert: true })
          .catch(() => null);
      });
      this.launcher.start();
      this.logger.log(`Bot running in redirect mode → @${redirectUsername}`);
      return;
    }

    const bot = this.bot;
    const form = (rawId: number | undefined) => this.form(rawId);
    const pairDeps = () => this.pairDeps();
    registerStartCommand(bot, this.logger, {
      botService: this.botService,
      analyticsService: this.analyticsService,
      accountService: this.accountService,
      analyticsEvents: this.analyticsEvents,
      linkService: this.linkService,
      form,
      pairDeps,
    });
    registerInfoCommands(bot, this.logger, { form });
    registerConsentActions(bot, this.logger, {
      botService: this.botService,
      accountService: this.accountService,
      pairDeps,
    });
    registerReminderActions(bot, this.logger, {
      snoozeDeps: () => this.snoozeDeps(),
    });

    const { accountService, botService, analyticsEvents } = this;
    registerFreeText(this.bot, this.logger, {
      accountService,
      botService,
      analytics: analyticsEvents,
    });

    setupBotMenu(this.bot, this.logger, this.shutdown.signal);

    this.launcher.start();
    // DM о старте — не здесь (это каждый рестарт, до listen): src/telegram/start-announce.ts.
  }

  /** Канал к владельцу настроен (бот и ADMIN_ID); без него notifyAdmin — false без попытки. */
  canNotifyAdmin(): boolean {
    return adminChat(this.bot) !== null;
  }

  /** Сообщение администратору; true — доставлено (admin-notify.ts). */
  notifyAdmin(text: string): Promise<boolean> {
    return sendAdminDm(this.bot, text, this.logger);
  }

  onModuleDestroy() {
    this.shutdown.abort();
    this.launcher?.stop();
    try {
      this.bot?.stop();
    } catch {
      /* expected on graceful shutdown */
    }
  }
}
