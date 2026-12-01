import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { PersistentThrottle } from '../api/persistent-throttle.decorator';
import { TelegramAuthGuard } from '../api/telegram-auth.guard';
import type { OptionalAuthRequest } from './optional-auth.guard';
import { SubscriptionMineService } from './subscription-mine';

@Controller('api/subscription')
@UseGuards(TelegramAuthGuard)
export class SubscriptionMineController {
  constructor(private readonly mine: SubscriptionMineService) {}

  @Get('mine')
  @Throttle({ long: { limit: 60, ttl: 3_600_000 } })
  get(@Req() req: OptionalAuthRequest) {
    return this.mine.findMine(req.webUser!.userId);
  }

  @Post('cancel-mine')
  @HttpCode(HttpStatus.OK)
  @Throttle({ long: { limit: 30, ttl: 3_600_000 } })
  @PersistentThrottle()
  cancel(@Req() req: OptionalAuthRequest) {
    return this.mine.cancelMine(req.webUser!.userId);
  }
}
