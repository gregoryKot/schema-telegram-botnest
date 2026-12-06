import {
  Controller,
  ForbiddenException,
  Get,
  Req,
  UseGuards,
} from '@nestjs/common';
import { uid, type AuthRequest } from '../api/request-utils';
import { TelegramAuthGuard } from '../api/telegram-auth.guard';
import { AccountService } from '../bot/account.service';
import { ConceptIndexService } from './concept-index.service';

// Сводка «режимы и схемы случая по клиентам» для Справочника и заголовки объектов карточек
// для общего поиска (casework-titles.ts). Только THERAPIST.
@Controller('api/therapy/concept-index')
@UseGuards(TelegramAuthGuard)
export class ConceptIndexController {
  constructor(
    private readonly index: ConceptIndexService,
    private readonly accountService: AccountService,
  ) {}

  @Get()
  async get(@Req() req: AuthRequest) {
    const therapistId = uid(req);
    const role = await this.accountService.getUserRole(therapistId);
    if (role !== 'THERAPIST') throw new ForbiddenException('Therapist only');
    const [clients, titles] = await Promise.all([
      this.index.index(therapistId),
      this.index.titles(therapistId),
    ]);
    return { clients, titles };
  }
}
