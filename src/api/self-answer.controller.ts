import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { uid, parseId } from './request-utils';
import { RequestKey } from './request-key';
import { SelfAnswerService } from '../bot/self-answer.service';
import { TelegramAuthGuard } from './telegram-auth.guard';
import { SelfAnswerDto } from './dto/self-answer.dto';

interface AuthRequest extends Request {
  webUser: { userId: bigint };
}

@Controller('api')
@UseGuards(TelegramAuthGuard)
export class SelfAnswerController {
  constructor(private readonly selfAnswers: SelfAnswerService) {}

  @Get('self-answers')
  getSelfAnswers(@Req() req: AuthRequest) {
    return this.selfAnswers.getSelfAnswers(uid(req));
  }

  @Post('self-answers')
  createSelfAnswer(
    @Req() req: AuthRequest,
    @Body() body: SelfAnswerDto,
    @RequestKey() key?: string,
  ) {
    const text = body.text.trim();
    if (!text) throw new BadRequestException('text required');
    return this.selfAnswers.createSelfAnswer(
      uid(req),
      { text, modeId: body.modeId },
      key,
    );
  }

  @Delete('self-answers/:id')
  deleteSelfAnswer(@Req() req: AuthRequest, @Param('id') id: string) {
    return this.selfAnswers.deleteSelfAnswer(
      uid(req),
      parseId(id, { int32: true }),
    );
  }
}
