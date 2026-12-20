import { Body, Controller, Get, Headers, Put } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { AdminThrottle, assertAdminKey } from './admin-key.util';
import {
  DEFAULT_SLOT_STEP_MIN,
  resolveSlotStep,
  saveSlotStep,
} from './slot-step';
import { SetSlotStepDto } from './slot-step.dto';

/** Шаг начала слотов в админке «Расписание». За x-admin-key, как booking-admin. */
@AdminThrottle()
@Controller('api/booking/admin/slot-step')
export class BookingSlotStepController {
  private readonly adminKey: string;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.adminKey = config.get<string>('ADMIN_BOOKING_KEY') ?? '';
  }

  /** Нет настройки — показываем 60: прежняя сетка прод-правила 50+10. */
  @Get()
  async get(@Headers('x-admin-key') key: string) {
    assertAdminKey(key, this.adminKey);
    const stepMin = await resolveSlotStep(this.prisma);
    return { stepMin: stepMin ?? DEFAULT_SLOT_STEP_MIN };
  }

  @Put()
  async set(@Body() dto: SetSlotStepDto, @Headers('x-admin-key') key: string) {
    assertAdminKey(key, this.adminKey);
    await saveSlotStep(this.prisma, dto.stepMin);
    return { stepMin: dto.stepMin };
  }
}
