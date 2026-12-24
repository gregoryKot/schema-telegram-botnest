import { Controller, Delete, Req, UseGuards } from '@nestjs/common';
import { ChildhoodService } from './childhood.service';
import { TelegramAuthGuard } from './telegram-auth.guard';
import { uid, type AuthRequest } from './request-utils';

// Сброс «колеса детства»: читают и пишут его TrackerController (GET/POST) и терапевт (client-childhood).
@Controller('api')
@UseGuards(TelegramAuthGuard)
export class ChildhoodController {
  constructor(private readonly childhood: ChildhoodService) {}

  @Delete('childhood-ratings')
  async deleteChildhoodRatings(@Req() req: AuthRequest) {
    await this.childhood.reset(uid(req));
    return { ok: true };
  }
}
