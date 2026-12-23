import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { isFromMax, SECRET_HEADER } from './max-webhook.config';

/** Гард, а не проверка в теле: срабатывает раньше разбора тела по DTO. */
@Injectable()
export class MaxWebhookGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    if (!isFromMax(req.headers[SECRET_HEADER])) throw new ForbiddenException();
    return true;
  }
}
