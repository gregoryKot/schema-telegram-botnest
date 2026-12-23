import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { SecurityLogService } from '../auth/security-log.service';
import { AdminKeyRejectedException, assertAdminKey } from './admin-key.util';

/**
 * Единственная проверка x-admin-key. Отказ пишется в аудит здесь же (IP, путь,
 * причина; присланный ключ — никогда): исключения гвардов интерцепторы не видят.
 * Модуль админ-контроллера импортирует AuthModule (SecurityLogService).
 */
@Injectable()
export class AdminKeyGuard implements CanActivate {
  private readonly adminKey: string;

  constructor(
    config: ConfigService,
    private readonly securityLog: SecurityLogService,
  ) {
    this.adminKey = config.get<string>('ADMIN_BOOKING_KEY') ?? '';
  }

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const provided = req.headers['x-admin-key'];
    try {
      assertAdminKey(
        typeof provided === 'string' ? provided : undefined,
        this.adminKey,
      );
    } catch (err) {
      if (err instanceof AdminKeyRejectedException) {
        this.securityLog.log('admin_key_rejected', {
          ip: req.ip,
          path: req.path,
          reason: err.reason,
        });
      }
      throw err;
    }
    return true;
  }
}
