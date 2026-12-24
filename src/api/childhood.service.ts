import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ChildhoodService {
  constructor(private readonly prisma: PrismaService) {}

  async reset(userId: bigint): Promise<void> {
    await this.prisma.childhoodRating.deleteMany({ where: { userId } });
  }
}
