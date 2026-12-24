import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { listCardClaims, resolveCardClaim } from './therapy-invite-card-claim';

@Injectable()
export class CardClaimsService {
  constructor(private readonly prisma: PrismaService) {}

  list(therapistId: bigint) {
    return listCardClaims(this.prisma, therapistId);
  }

  resolve(
    therapistId: bigint,
    clientId: bigint,
    cardId: number,
    accept: boolean,
  ) {
    return resolveCardClaim(this.prisma, therapistId, clientId, cardId, accept);
  }
}
