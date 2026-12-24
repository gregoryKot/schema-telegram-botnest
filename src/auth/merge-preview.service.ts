import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import { buildMergePreview } from './merge-preview';
import { MergeService } from './merge.service';

@Injectable()
export class MergePreviewService {
  constructor(
    private readonly auth: AuthService,
    private readonly merge: MergeService,
    private readonly prisma: PrismaService,
  ) {}

  preview(token: string, callerId: bigint) {
    const deps = { auth: this.auth, merge: this.merge, prisma: this.prisma };
    return buildMergePreview(deps, token, callerId);
  }
}
