import { BadRequestException, NotFoundException } from '@nestjs/common';
import { isClientCode } from './client-ref';

/** Числовой id и мусор не принимаются: в пути — 404, в теле (clientId, clientIds[]) — 400. */
export function assertCodesOnly(
  params: Record<string, string>,
  inBody: unknown[],
): void {
  if ('clientId' in params && !isClientCode(params.clientId))
    throw new NotFoundException('Client not found');
  if (!inBody.every(isClientCode))
    throw new BadRequestException('Client must be a card code');
}
