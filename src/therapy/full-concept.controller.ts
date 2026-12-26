import {
  Body,
  Controller,
  Get,
  Param,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { AuthRequest } from '../api/request-utils';
import { TelegramAuthGuard } from '../api/telegram-auth.guard';
import { AccountService } from '../bot/account.service';
import { ClientRefGuard } from './client-ref.guard';
import { therapistConceptKey } from './concept-access';
import { FullConceptSaveDto } from './dto/full-concept.dto';
import { FullConceptService } from './full-concept.service';

// «Полная концептуализация» — только терапевту: у клиента ручки на неё нет.
@Controller('api/therapy')
@UseGuards(TelegramAuthGuard, ClientRefGuard)
export class FullConceptController {
  constructor(
    private readonly fullConcept: FullConceptService,
    private readonly accountService: AccountService,
  ) {}

  @Get('full-concept/:clientId')
  async read(@Req() req: AuthRequest, @Param('clientId') clientId: string) {
    const key = await therapistConceptKey(this.accountService, req, clientId);
    return this.fullConcept.get(key);
  }

  @Put('full-concept/:clientId')
  async save(
    @Req() req: AuthRequest,
    @Param('clientId') clientId: string,
    @Body() body: FullConceptSaveDto,
  ) {
    const key = await therapistConceptKey(this.accountService, req, clientId);
    return this.fullConcept.save(key, body.baseVersion, body.patch);
  }
}
