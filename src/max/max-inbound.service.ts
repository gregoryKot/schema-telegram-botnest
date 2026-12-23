// Входящее сообщение боту MAX (правило №7). Решение — общее с Telegram
// (src/free-text/free-text-reply.ts); здесь адресат, форма обращения и отправка.
import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { AnalyticsService } from '../analytics/analytics.service';
import { ChannelHttpError, describeHttpError } from '../channel/channel-http';
import { PointerWindow, replyToFreeText } from '../free-text/free-text-reply';
import {
  AddressForm,
  normalizeAddressForm,
} from '../notification/address-form';
import { maxDirectSender } from '../notification/max-direct';
import { toMaxText } from '../notification/max-text';
import { openDiaryButton } from '../notification/notification.buttons';
import { PrismaService } from '../prisma/prisma.service';
import type { MaxUpdateDto } from './dto/max-update.dto';

const POINTER_TEXT = toMaxText(
  'Бот переписку не ведёт. Дневники и практики живут в приложении, оно открывается по ссылке.',
  { inline_keyboard: [[openDiaryButton]] },
);

/** Кто и что написал боту лично; null — отвечать не на что. Команд у бота MAX нет. */
export function dialogText(
  update: MaxUpdateDto,
): { userId: string; text: string } | null {
  const { message } = update;
  if (update.update_type !== 'message_created' || !message) return null;
  if (message.recipient.chat_type !== 'dialog') return null;
  const { sender } = message;
  const text = message.body?.text;
  if (!sender || sender.is_bot || !text) return null;
  return { userId: String(sender.user_id), text };
}

@Injectable()
export class MaxInboundService {
  private readonly logger = new Logger(MaxInboundService.name);
  private readonly pointers = new PointerWindow<string>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly analytics: AnalyticsService,
  ) {}

  async handle(update: MaxUpdateDto): Promise<void> {
    const incoming = dialogText(update);
    if (!incoming) return;
    const { userId, text } = incoming;
    await replyToFreeText(
      {
        form: (id) => this.form(id),
        sendCrisisCard: (card) => this.sendCard(userId, card),
        sendPointer: () => this.sendPointer(userId),
        trackCrisis: () =>
          this.analytics.track(null, 'crisis_card_shown', { surface: 'max' }),
        pointers: this.pointers,
      },
      userId,
      text,
    );
  }

  /** Отправка в MAX; отдельным методом — e2e подменяет выход в сеть. */
  async send(maxUserId: string, text: string): Promise<void> {
    await maxDirectSender()?.(maxUserId, text);
  }

  /**
   * Не дошла карточка — отвечаем площадке ошибкой: MAX повторит событие (до 10
   * раз). Отказ 4xx (бот остановлен) повтором не лечится — только лог.
   */
  private async sendCard(maxUserId: string, card: string): Promise<boolean> {
    try {
      await this.send(maxUserId, card);
      return true;
    } catch (err) {
      this.logger.error(
        `кризисная карточка в MAX не ушла: ${describeHttpError(err)}`,
      );
      const final =
        err instanceof ChannelHttpError &&
        err.status >= 400 &&
        err.status < 500 &&
        err.status !== 429;
      if (!final) throw new ServiceUnavailableException();
      return false;
    }
  }

  private async sendPointer(maxUserId: string): Promise<void> {
    try {
      await this.send(maxUserId, POINTER_TEXT);
    } catch (err) {
      this.logger.warn(`указатель в MAX не ушёл: ${describeHttpError(err)}`);
    }
  }

  private async form(maxUserId: string): Promise<AddressForm> {
    const row = await this.prisma.authProvider.findUnique({
      where: {
        provider_providerId: { provider: 'max', providerId: maxUserId },
      },
      select: { user: { select: { addressForm: true } } },
    });
    return normalizeAddressForm(row?.user.addressForm);
  }
}
