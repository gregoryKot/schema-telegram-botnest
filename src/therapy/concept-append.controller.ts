import { Body, Controller, Param, Post, Req, UseGuards } from '@nestjs/common';
import type { AuthRequest } from '../api/request-utils';
import { TelegramAuthGuard } from '../api/telegram-auth.guard';
import { ClientRefGuard } from './client-ref.guard';
import { AccountService } from '../bot/account.service';
import { ConceptAppendDto } from './dto/concept-append.dto';
import { ConceptNeedsDto } from './dto/concept-needs.dto';
import { ConceptRemoveDto } from './dto/concept-remove.dto';
import { therapistConceptKey } from './concept-access';
import { ConceptCaseworkService } from './concept-casework.service';

// Холст «Графических карт» пишет в концептуализацию клиента: дописывает режимы,
// схемы и связи (#963) и сохраняет колесо потребностей. Отдельный контроллер:
// соседний therapy-notes.controller.ts под храповиком размера (правило №10).
// Доступ — роль THERAPIST и активная связь с клиентом (concept-access.ts).
// Ответ — та же форма, что у POST conceptualization/:clientId (поля и история).
@Controller('api/therapy')
@UseGuards(TelegramAuthGuard, ClientRefGuard)
export class ConceptAppendController {
  constructor(
    private readonly casework: ConceptCaseworkService,
    private readonly accountService: AccountService,
  ) {}

  @Post('conceptualization/:clientId/append')
  async append(
    @Req() req: AuthRequest,
    @Param('clientId') clientId: string,
    @Body() body: ConceptAppendDto,
  ) {
    const key = await therapistConceptKey(this.accountService, req, clientId);
    return this.casework.append(key, body);
  }

  // «Убрать из концептуализации» из справочника: снимает id из списков (concept-remove.ts).
  @Post('conceptualization/:clientId/remove')
  async remove(
    @Req() req: AuthRequest,
    @Param('clientId') clientId: string,
    @Body() body: ConceptRemoveDto,
  ) {
    const key = await therapistConceptKey(this.accountService, req, clientId);
    return this.casework.remove(key, body);
  }

  // Колесо потребностей целиком (replace, последний пишет) — concept-needs.ts.
  @Post('conceptualization/:clientId/needs')
  async saveNeeds(
    @Req() req: AuthRequest,
    @Param('clientId') clientId: string,
    @Body() body: ConceptNeedsDto,
  ) {
    const key = await therapistConceptKey(this.accountService, req, clientId);
    return this.casework.saveNeeds(key, body.needLinks);
  }
}
