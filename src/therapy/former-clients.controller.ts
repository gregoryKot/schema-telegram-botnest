import {
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  parseId as parseIdShared,
  uid,
  type AuthRequest,
} from '../api/request-utils';
import { TelegramAuthGuard } from '../api/telegram-auth.guard';
import { FormerClientRefGuard } from './client-ref.guard';
import { PrismaService } from '../prisma/prisma.service';
import { AccountService } from '../bot/account.service';
import { TherapyRelationsService } from './therapy-relations.service';
import { TherapyNotesService } from './therapy-notes.service';
import { ModeMapsService } from './mode-maps.service';
import { TherapyPlanService } from './therapy-plan.service';
import { TherapyPathService } from './therapy-path.service';
import { therapistConceptKey } from './concept-access';
import { findNotePlanWork } from './note-plan-work';
import { listFormerClients } from './former-clients';
import { ModeMapDeniedError } from './therapy-errors';

const parseId = (raw: string): number => parseIdShared(raw, { int32: true });

// «Бывшие клиенты» терапевта (аудит 2026-11-29, Т4; former-clients.ts): ТОЛЬКО
// ЧТЕНИЕ его собственных записей о клиенте, который отключился сам. Данных
// самого клиента здесь нет (дневник, карточки, трекер, YSQ, задания) — ни одна
// ручка не зовёт ClientData/Diary-сервисы. Чужой терапевт и не-бывший клиент —
// 404 (assertFormerClient внутри assertHasClient(…, former)).
@Controller('api/therapy/former-clients')
@UseGuards(TelegramAuthGuard, FormerClientRefGuard)
export class FormerClientsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accountService: AccountService,
    private readonly relations: TherapyRelationsService,
    private readonly notes: TherapyNotesService,
    private readonly modeMaps: ModeMapsService,
    private readonly plan: TherapyPlanService,
    private readonly path: TherapyPathService,
  ) {}

  @Get()
  async list(@Req() req: AuthRequest) {
    const therapistId = uid(req);
    const role = await this.accountService.getUserRole(therapistId);
    if (role !== 'THERAPIST') throw new ForbiddenException('Therapist only');
    return { clients: await listFormerClients(this.prisma, therapistId) };
  }

  @Get(':clientId/notes')
  async getNotes(@Req() req: AuthRequest, @Param('clientId') c: string) {
    const k = await this.key(req, c);
    return this.notes.getNotes(k.therapistId, k.clientId, true);
  }

  @Get(':clientId/notes/work')
  async getWork(@Req() req: AuthRequest, @Param('clientId') c: string) {
    const k = await this.key(req, c);
    return this.notes.getSessionWork(k.therapistId, k.clientId, true);
  }

  @Get(':clientId/notes/plan-work')
  async getPlanWork(@Req() req: AuthRequest, @Param('clientId') c: string) {
    const k = await this.key(req, c);
    await this.relations.assertHasClient(k.therapistId, k.clientId, true);
    return findNotePlanWork(this.prisma, k.therapistId, k.clientId);
  }

  @Get(':clientId/notes/one/:noteId')
  async getNote(
    @Req() req: AuthRequest,
    @Param('clientId') c: string,
    @Param('noteId') noteId: string,
  ) {
    const k = await this.key(req, c);
    return this.notes.getNote(k.therapistId, k.clientId, parseId(noteId), true);
  }

  @Get(':clientId/conceptualization')
  async getConcept(@Req() req: AuthRequest, @Param('clientId') c: string) {
    const k = await this.key(req, c);
    return this.notes.getConceptualization(k.therapistId, k.clientId, true);
  }

  @Get(':clientId/mode-maps')
  async listMaps(@Req() req: AuthRequest, @Param('clientId') c: string) {
    const k = await this.key(req, c);
    return this.modeMaps.listModeMaps(k.therapistId, k.clientId, true);
  }

  @Get(':clientId/mode-maps/:mapId')
  async getMap(
    @Req() req: AuthRequest,
    @Param('clientId') c: string,
    @Param('mapId') mapId: string,
  ) {
    const { therapistId: tid, clientId: cid } = await this.key(req, c);
    const id = parseId(mapId);
    // Карта другого клиента этого терапевта по чужому :clientId не открывается.
    const own = await this.modeMaps.listModeMaps(tid, cid, true);
    if (!own.some((m) => m.id === id)) throw new NotFoundException();
    return this.modeMaps.getModeMap(tid, id, true).catch((e: unknown) => {
      if (e instanceof ModeMapDeniedError) throw new NotFoundException();
      throw e;
    });
  }

  @Get(':clientId/plan')
  async getPlan(@Req() req: AuthRequest, @Param('clientId') c: string) {
    const k = await this.key(req, c);
    return this.plan.list(k.therapistId, k.clientId, true);
  }

  @Get(':clientId/path')
  async getPath(@Req() req: AuthRequest, @Param('clientId') c: string) {
    const k = await this.key(req, c);
    return { path: await this.path.get(k.therapistId, k.clientId, true) };
  }

  private key(req: AuthRequest, clientId: string) {
    return therapistConceptKey(this.accountService, req, clientId);
  }
}
