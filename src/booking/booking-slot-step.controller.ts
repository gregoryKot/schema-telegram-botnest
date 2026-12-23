import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AdminThrottle } from './admin-key.util';
import { AdminKeyGuard } from './admin-key.guard';
import {
  DEFAULT_SLOT_STEP_MIN,
  resolveSlotStep,
  saveSlotStep,
} from './slot-step';
import { SetSlotStepDto } from './slot-step.dto';

/** Шаг начала слотов в админке «Расписание». За x-admin-key, как booking-admin. */
@AdminThrottle()
@UseGuards(AdminKeyGuard)
@Controller('api/booking/admin/slot-step')
export class BookingSlotStepController {
  constructor(private readonly prisma: PrismaService) {}

  /** Нет настройки — показываем 60: прежняя сетка прод-правила 50+10. */
  @Get()
  async get() {
    const stepMin = await resolveSlotStep(this.prisma);
    return { stepMin: stepMin ?? DEFAULT_SLOT_STEP_MIN };
  }

  @Put()
  async set(@Body() dto: SetSlotStepDto) {
    await saveSlotStep(this.prisma, dto.stepMin);
    return { stepMin: dto.stepMin };
  }
}
