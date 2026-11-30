import { ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { TelegramAuthGuard } from '../api/telegram-auth.guard';

export type OptionalAuthRequest = Request & {
  webUser?: { userId: bigint };
};

// Подписку оформляют и без входа (гость), но вошедший (Bearer / подпись
// Telegram / MAX) обязан попасть в userId: иначе удаление и слияние аккаунта
// подписку не найдут. Заголовок есть — проверяем строго (битый → 401), нет — гость.
@Injectable()
// Наследует зависимости TelegramAuthGuard — отдельный провайдер не нужен.
export class OptionalAuthGuard extends TelegramAuthGuard {
  override async canActivate(context: ExecutionContext): Promise<boolean> {
    const h = context.switchToHttp().getRequest<Request>().headers;
    if (h['authorization'] || h['x-telegram-init-data'] || h['x-max-init-data'])
      return super.canActivate(context);
    return true;
  }
}
