import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { uid } from './request-utils';
import { HardDayPlanService } from '../bot/hard-day-plan.service';
import { TelegramAuthGuard } from './telegram-auth.guard';
import { HardDayPlanDto } from './dto/hard-day-plan.dto';

interface AuthRequest extends Request {
  webUser: { userId: bigint };
}

@Controller('api')
@UseGuards(TelegramAuthGuard)
export class HardDayPlanController {
  constructor(private readonly plans: HardDayPlanService) {}

  @Get('hard-day-plan')
  getPlan(@Req() req: AuthRequest) {
    return this.plans.getPlan(uid(req));
  }

  @Post('hard-day-plan')
  savePlan(@Req() req: AuthRequest, @Body() body: HardDayPlanDto) {
    const phrase = body.phrase.trim();
    if (!phrase) throw new BadRequestException('phrase required');
    return this.plans.savePlan(uid(req), { phrase, actions: body.actions });
  }

  @Delete('hard-day-plan')
  deletePlan(@Req() req: AuthRequest) {
    return this.plans.deletePlan(uid(req));
  }
}
