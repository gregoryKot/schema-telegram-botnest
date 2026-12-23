import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { MaxUpdateDto } from './dto/max-update.dto';
import { MaxInboundService } from './max-inbound.service';
import { MaxWebhookGuard } from './max-webhook.guard';

@Controller('api/max')
export class MaxWebhookController {
  constructor(private readonly inbound: MaxInboundService) {}

  // Площадка шлёт события всех людей с немногих адресов, бакет — по IP:
  // общего «10 в секунду» мало, а 429 задержал бы карточку на минуту повтора.
  @Post('webhook')
  @HttpCode(200)
  @UseGuards(MaxWebhookGuard)
  @Throttle({
    short: { limit: 50, ttl: 1_000 },
    long: { limit: 1_000, ttl: 60_000 },
  })
  async receive(@Body() update: MaxUpdateDto): Promise<{ ok: true }> {
    await this.inbound.handle(update);
    return { ok: true };
  }
}
