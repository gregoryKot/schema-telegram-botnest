import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { FLAG_FIELDS } from './flag-fields';

// Флаги для GET: реестр плюс therapistMode (его ставит сервер из role).
const FLAG_FIELDS_READ = [...FLAG_FIELDS, 'therapistMode'] as const;

@Injectable()
export class UserFlagsService {
  constructor(private readonly prisma: PrismaService) {}

  async read(userId: bigint) {
    const select: Prisma.UserSelect = {};
    for (const f of FLAG_FIELDS_READ) select[f] = true;
    const u = await this.prisma.user.findUnique({
      where: { id: userId },
      select,
    });
    return u ?? {};
  }
}
