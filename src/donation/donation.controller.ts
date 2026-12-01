import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  BadRequestException,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { PersistentThrottle } from '../api/persistent-throttle.decorator';
import { DonationService } from './donation.service';
import { DonateDto } from './donation.dto';
import {
  OptionalAuthGuard,
  type OptionalAuthRequest,
} from '../subscription/optional-auth.guard';

@Controller('api/donation')
export class DonationController {
  constructor(private readonly donation: DonationService) {}

  /** POST /api/donation — create a donation, returns { paymentUrl } to redirect to. */
  @Post()
  @HttpCode(HttpStatus.OK)
  @Throttle({ long: { limit: 20, ttl: 3_600_000 } })
  @PersistentThrottle()
  @UseGuards(OptionalAuthGuard)
  async donate(@Body() dto: DonateDto, @Req() req: OptionalAuthRequest) {
    if (dto.website) throw new BadRequestException('rejected'); // honeypot
    const { amount, source, email, comment } = dto;
    return this.donation.create({
      amount,
      source,
      email,
      comment,
      userId: req.webUser?.userId,
    });
  }
}
