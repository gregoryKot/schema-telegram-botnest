import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthRequest } from '../api/request-utils';
import { assertCodesOnly } from './client-ref-check';
import { PLAN_CLIENTS_MAX } from './dto/plan.dto';
import {
  type ClientRefScope,
  isClientCode,
  resolveClientCodes,
} from './client-ref';

interface RefRequest extends AuthRequest {
  params?: Record<string, string>;
  body?: unknown;
}

/** Код карточки → id клиента в `:clientId`, `body.clientId(s)`; не код — отказ (assertCodesOnly). */
@Injectable()
export class ClientRefGuard implements CanActivate {
  protected readonly scope: ClientRefScope = 'active';

  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RefRequest>();
    const params = req.params ?? {};
    const body = (
      req.body && typeof req.body === 'object' ? req.body : {}
    ) as Record<string, unknown>;
    // Длинный список до ValidationPipe не резолвится: его отобьёт ArrayMaxSize.
    const list =
      Array.isArray(body.clientIds) && body.clientIds.length <= PLAN_CLIENTS_MAX
        ? (body.clientIds as unknown[])
        : [];
    const inBody = [body.clientId, ...list].filter((v) => v !== undefined);
    assertCodesOnly(params, inBody);
    const codes = [params.clientId, ...inBody].filter(isClientCode);
    if (!codes.length) return true;

    const ids = await resolveClientCodes(
      this.prisma,
      req.webUser.userId,
      codes,
      this.scope,
    );
    const swap = (v: unknown) => (isClientCode(v) ? String(ids.get(v)) : v);
    if (isClientCode(params.clientId))
      params.clientId = swap(params.clientId) as string;
    if (isClientCode(body.clientId)) body.clientId = swap(body.clientId);
    if (list.length) body.clientIds = list.map(swap);
    return true;
  }
}

/** «Бывшие клиенты» (former-clients.controller.ts): код ищется среди завершённых связей. */
@Injectable()
export class FormerClientRefGuard extends ClientRefGuard {
  protected readonly scope: ClientRefScope = 'ended';
}
