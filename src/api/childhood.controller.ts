import { Controller, Delete, Req, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TelegramAuthGuard } from './telegram-auth.guard';
import { uid, type AuthRequest } from './request-utils';

// Сброс «колеса детства»: читают и пишут его TrackerController (GET/POST) и терапевт (client-childhood).
@Controller('api')
@UseGuards(TelegramAuthGuard)
export class ChildhoodController {
  constructor(private readonly prisma: PrismaService) {}

  @Delete('childhood-ratings')
  async deleteChildhoodRatings(@Req() req: AuthRequest) {
    await this.prisma.childhoodRating.deleteMany({
      where: { userId: uid(req) },
    });
    return { ok: true };
  }
}
