// Лимит писем на АДРЕС ПОЛУЧАТЕЛЯ (№5): лимит ручки считает отправителя, и с
// нескольких аккаунтов чужой ящик засыпался бы письмами привязки. Считается до
// проверки «адрес занят», поэтому 429 не выдаёт, есть ли такой аккаунт.
import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { createHash } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { PostgresThrottleStorage } from '../api/postgres-throttle-storage';
import { throttleErrorMessage } from '../api/throttle-error-message';

export const RECIPIENT_WINDOWS = [
  { name: 'hour', limit: 3, ttl: 3_600_000 },
  { name: 'day', limit: 6, ttl: 24 * 3_600_000 },
] as const;

/** Адрес в ключе счётчика — только хешем. */
export const recipientKey = (window: string, email: string): string => {
  const hash = createHash('sha256').update(email.toLowerCase().trim());
  return `email-to:${window}:${hash.digest('hex')}`;
};

@Injectable()
export class EmailRecipientLimitGuard implements CanActivate {
  private readonly storage: PostgresThrottleStorage;

  constructor(prisma: PrismaService) {
    this.storage = new PostgresThrottleStorage(prisma);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<{ body?: unknown }>();
    const email = (req.body as { email?: unknown } | undefined)?.email;
    // Не строка — письма не будет: отвергнет ValidationPipe.
    if (typeof email !== 'string') return true;
    for (const { name, limit, ttl } of RECIPIENT_WINDOWS) {
      const hit = await this.storage.increment(
        recipientKey(name, email),
        ttl,
        limit,
        ttl,
      );
      if (hit.isBlocked) {
        throw new HttpException(
          throttleErrorMessage(hit),
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }
    return true;
  }
}
