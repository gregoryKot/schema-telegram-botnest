import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { uid, type AuthRequest } from '../api/request-utils';
import { parseClientId } from '../api/parse-user-id';
import { TelegramAuthGuard } from '../api/telegram-auth.guard';
import { ClientRefGuard } from './client-ref.guard';
import { AccountService } from '../bot/account.service';
import { ConceptShareDto } from './dto/concept-share.dto';
import { ConceptCaseworkService } from './concept-casework.service';

// Схема случая для клиента: терапевт включает показ тумблером во вкладке
// «Концептуализация», клиент открывает её из «Мой терапевт» (только чтение).
// Отдельный контроллер: therapy-notes.controller.ts под храповиком размера
// (правило №10). Что видит клиент — белый список client-concept-view.ts.
@Controller('api/therapy')
@UseGuards(TelegramAuthGuard, ClientRefGuard)
export class ClientConceptController {
  constructor(
    private readonly casework: ConceptCaseworkService,
    private readonly accountService: AccountService,
  ) {}

  // Клиент: своя схема от терапевта из «Мой терапевт». Нет связи, не показана
  // или показ выключен — 404 (клиенту всё равно, по какой из причин).
  @Get('my-concept')
  async getMyConcept(@Req() req: AuthRequest) {
    const view = await this.casework.findShared(uid(req));
    if (!view) throw new NotFoundException('Case scheme is not shared');
    return view;
  }

  // Терапевт: показать клиенту схему случая или убрать показ.
  @Patch('conceptualization/:clientId/share')
  async share(
    @Req() req: AuthRequest,
    @Param('clientId') clientId: string,
    @Body() body: ConceptShareDto,
  ) {
    const therapistId = uid(req);
    const role = await this.accountService.getUserRole(therapistId);
    if (role !== 'THERAPIST') throw new ForbiddenException('Therapist only');
    const key = { therapistId, clientId: parseClientId(clientId) };
    return this.casework.setShared(key, body.shared);
  }
}
