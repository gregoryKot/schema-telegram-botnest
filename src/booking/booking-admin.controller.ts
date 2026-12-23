import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Put,
  BadRequestException,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BookingService } from './booking.service';
import { AvailabilityService } from './availability.service';
import { RobokassaService } from './robokassa.service';
import { MeetingService } from './meeting.service';
import { CalendarBusyService } from './calendar-busy.service';
import { buildCalendarStatus } from './booking-admin.calendar';
import { buildAdminStatus } from './booking-admin.status';
import { PricingService } from './pricing.service';
import { SetPriceDto, SetSubPriceDto } from './booking-price.dto';
import { SubscriptionService } from '../subscription/subscription.service';
import { AdminThrottle } from './admin-key.util';
import { AdminKeyGuard } from './admin-key.guard';
import {
  CreateRuleDto,
  SetScheduleTimezoneDto,
  ToggleRuleDto,
} from './booking-admin.dto';
import { isValidTimeZone } from './client-timezone-names';

/**
 * Admin booking endpoints, guarded by ADMIN_BOOKING_KEY. The key is passed in
 * the `x-admin-key` request header (not query/body) so it never lands in
 * server access logs or browser history.
 */
@AdminThrottle()
@UseGuards(AdminKeyGuard)
@Controller('api/booking/admin')
export class BookingAdminController {
  constructor(
    private readonly booking: BookingService,
    private readonly availability: AvailabilityService,
    private readonly robokassa: RobokassaService,
    private readonly meeting: MeetingService,
    private readonly calendar: CalendarBusyService,
    private readonly pricing: PricingService,
    private readonly subs: SubscriptionService,
    private readonly config: ConfigService,
  ) {}

  /** GET /admin/prices — session prices in every currency (for the admin form). */
  @Get('prices')
  async prices() {
    return this.pricing.getOptions();
  }

  /** PATCH /admin/price — set a session price (rubles unless `currency` is given). */
  @Patch('price')
  async setPrice(@Body() body: SetPriceDto) {
    await this.pricing.setPrice(body.type, Number(body.amount), body.currency);
    return { ok: true };
  }

  /** GET /admin/status — which integrations the running server actually sees (no secrets). */
  @Get('status')
  async status() {
    // Fail-open inside buildCalendarStatus/getBusyTimes.
    const cal = await buildCalendarStatus(this.calendar);
    return buildAdminStatus(this.config, this.meeting, this.robokassa, cal);
  }

  // ── Bookings ──────────────────────────────────────────────────────────────

  @Post('confirm/:id')
  @HttpCode(HttpStatus.OK)
  async confirm(@Param('id', ParseIntPipe) id: number) {
    return this.booking.confirm(id);
  }

  /** POST /admin/cancel/:id — отмена владельцем в любой срок (публичная
   *  cancel/:token держит cutoff 24 ч). Переход тот же, токен с сервера не уходит. */
  @Post('cancel/:id')
  @HttpCode(HttpStatus.OK)
  async cancel(@Param('id', ParseIntPipe) id: number) {
    const { cancelToken } = await this.booking.getById(id);
    return this.booking.cancel(cancelToken, false);
  }

  @Get('list')
  async list(@Query('filter') filter?: string) {
    const allowed = ['upcoming', 'past', 'cancelled', 'all'] as const;
    const f = (allowed as readonly string[]).includes(filter ?? '')
      ? (filter as (typeof allowed)[number])
      : 'upcoming';
    return this.booking.list(f);
  }

  // ── Subscriptions ─────────────────────────────────────────────────────────

  /** GET /admin/sub-prices — current subscription prices (month/year). */
  @Get('sub-prices')
  async subPrices() {
    return this.subs.getOptions();
  }

  /** PATCH /admin/sub-price — set a subscription price (rubles). */
  @Patch('sub-price')
  async setSubPrice(@Body() body: SetSubPriceDto) {
    await this.subs.setPrice(
      body.period === 'year' ? 'year' : 'month',
      Number(body.amount),
    );
    return { ok: true };
  }

  // ── Availability rules ────────────────────────────────────────────────────

  @Get('rules')
  async listRules() {
    return this.availability.list();
  }

  @Post('rules')
  @HttpCode(HttpStatus.OK)
  async createRule(@Body() dto: CreateRuleDto) {
    return this.availability.create(dto);
  }

  @Patch('rules/:id')
  async toggleRule(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ToggleRuleDto,
  ) {
    return this.availability.setActive(id, body.isActive);
  }

  @Delete('rules/:id')
  async deleteRule(@Param('id', ParseIntPipe) id: number) {
    return this.availability.remove(id);
  }

  // ── Пояс расписания ───────────────────────────────────────────────────────

  @Get('schedule-timezone')
  async getScheduleTimezone() {
    return { timezone: await this.availability.getTimezone() };
  }

  /** Переводит все правила в новый пояс, сохраняя реальное время приёма. */
  @Put('schedule-timezone')
  async setScheduleTimezone(@Body() dto: SetScheduleTimezoneDto) {
    if (!isValidTimeZone(dto.timezone)) {
      throw new BadRequestException('Unknown timezone');
    }
    return this.availability.setTimezone(dto.timezone);
  }
}
