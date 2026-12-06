import { Logger, Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Telegraf } from 'telegraf';
import { TELEGRAF_BOT } from './telegram.constants';
import { telegramAgent } from './telegram-agent';
import { installUpdateSafety } from './telegram.bot-catch';
import { PrismaService } from '../prisma/prisma.service';
import {
  botActivityMiddleware,
  prismaBotActivityRecorder,
} from './bot-activity.middleware';

const logger = new Logger('TelegramProviders');

export const TELEGRAM_PROVIDERS: Provider[] = [
  {
    provide: TELEGRAF_BOT,
    useFactory: async (config: ConfigService, prisma: PrismaService) => {
      const token = config.get<string>('BOT_TOKEN');
      if (!token) {
        logger.error('BOT_TOKEN is missing');
        throw new Error('Invalid BOT_TOKEN');
      }

      const bot = new Telegraf(token, {
        telegram: { agent: telegramAgent() },
      });
      // До хендлеров: группы не обслуживаем, хвост очереди режем, ошибки ловим.
      installUpdateSafety(bot);
      // Действие в боте — тоже заход для удержания (в фоне, раз в день).
      bot.use(botActivityMiddleware(prismaBotActivityRecorder(prisma)));
      try {
        const me = await bot.telegram.getMe();
        logger.log(`Bot authorized: @${me.username ?? me.id}`);
      } catch (err) {
        // Network unreachable at startup (e.g. Amvera → Telegram timeout).
        // Return the bot anyway — it will retry on the first update or launch().
        logger.warn(
          `getMe failed at startup (bot may recover): ${(err as Error).message}`,
        );
      }
      return bot;
    },
    inject: [ConfigService, PrismaService],
  },
];
