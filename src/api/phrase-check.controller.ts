import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { uid, parseId, type AuthRequest } from './request-utils';
import { RequestKey } from './request-key';
import { PhraseCheckService } from '../bot/phrase-check.service';
import { TelegramAuthGuard } from './telegram-auth.guard';
import { PhraseCheckDto, UpdatePhraseCheckDto } from './dto/phrase-check.dto';
import type { PhraseMarkId } from '../bot/phrase-check.constants';

@Controller('api')
@UseGuards(TelegramAuthGuard)
export class PhraseCheckController {
  constructor(private readonly phraseChecks: PhraseCheckService) {}

  @Get('phrase-checks')
  getPhraseChecks(@Req() req: AuthRequest) {
    return this.phraseChecks.getPhraseChecks(uid(req));
  }

  @Get('phrase-checks/:id') // «Мой путь»: запись по id
  getPhraseCheck(@Req() req: AuthRequest, @Param('id') id: string) {
    const checkId = parseId(id, { int32: true });
    return this.phraseChecks.getPhraseCheck(uid(req), checkId);
  }

  @Post('phrase-checks')
  createPhraseCheck(
    @Req() req: AuthRequest,
    @Body() body: PhraseCheckDto,
    @RequestKey() key?: string,
  ) {
    return this.phraseChecks.createPhraseCheck(
      uid(req),
      {
        phrase: body.phrase.trim(),
        marks: body.marks as PhraseMarkId[],
        rewrite: body.rewrite?.trim() || undefined,
        inWarmWords: body.inWarmWords ?? false,
      },
      key,
    );
  }

  // Правится только rewrite: фраза и приметы — факт момента.
  @Patch('phrase-checks/:id')
  updatePhraseCheck(
    @Req() req: AuthRequest,
    @Param('id') id: string,
    @Body() body: UpdatePhraseCheckDto,
  ) {
    return this.phraseChecks.updatePhraseCheck(
      uid(req),
      parseId(id, { int32: true }),
      body.rewrite.trim() || undefined,
    );
  }

  @Delete('phrase-checks/:id')
  deletePhraseCheck(@Req() req: AuthRequest, @Param('id') id: string) {
    return this.phraseChecks.deletePhraseCheck(
      uid(req),
      parseId(id, { int32: true }),
    );
  }
}
