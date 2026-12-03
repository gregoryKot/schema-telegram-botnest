// Согласие на рекламу в боте: тумблер в /settings и отказ одной командой
// /ads_off (её называет каждая рекламная рассылка). Тексты безличные.
import {
  Injectable,
  Inject,
  Optional,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { Telegraf, Context } from 'telegraf';
import { TELEGRAF_BOT } from './telegram.constants';
import { failSettings } from './callback-failure';
import { BotService } from '../bot/bot.service';
import { AccountService } from '../bot/account.service';
import { AdsConsentService } from '../bot/ads-consent.service';
import { buildSettingsView } from './telegram.settings.view';

import { ADS_OFF_COMMAND, ADS_TOGGLE } from './telegram.ads-consent.view';

const ON_TEXT =
  'Согласие на рекламные сообщения дано. Иногда здесь будут предложения о платных ' +
  'консультациях — с пометкой «Реклама». Отказаться: /ads_off или в /settings.';
const OFF_TEXT =
  'Рекламные сообщения больше не придут. Вернуть можно в /settings.';

@Injectable()
export class TelegramAdsConsentService implements OnModuleInit {
  private readonly logger = new Logger(TelegramAdsConsentService.name);

  constructor(
    @Inject(TELEGRAF_BOT)
    @Optional()
    private readonly bot: Telegraf<Context> | null,
    private readonly botService: BotService,
    private readonly accountService: AccountService,
    private readonly ads: AdsConsentService,
  ) {}

  onModuleInit() {
    if (!this.bot) return;
    this.bot.action(ADS_TOGGLE, async (ctx) => {
      try {
        await ctx.answerCbQuery();
        if (!ctx.from?.id) return;
        const userId = await this.accountService.canonicalUserId(ctx.from.id);
        const on = !(await this.ads.isOn(userId));
        await this.ads.set(userId, on, 'bot');
        const { text, keyboard } = await buildSettingsView(
          this.botService,
          userId,
        );
        await ctx.editMessageText(text, keyboard);
        await ctx.reply(on ? ON_TEXT : OFF_TEXT);
      } catch (err) {
        await failSettings(this.logger, ctx, ADS_TOGGLE, err);
      }
    });
    this.bot.command(ADS_OFF_COMMAND, async (ctx) => {
      try {
        const userId = await this.accountService.canonicalUserId(ctx.from.id);
        await this.ads.set(userId, false, 'ad');
        await ctx.reply(OFF_TEXT);
      } catch (err) {
        this.logger.error('ads_off failed', err);
        await ctx.reply('Не получилось. Повторить: /ads_off').catch(() => null);
      }
    });
  }
}
