import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { findClientPath } from './client-path';

@Injectable()
export class ClientPathService {
  constructor(private readonly prisma: PrismaService) {}

  find(userId: bigint) {
    return findClientPath(this.prisma, userId);
  }
}
