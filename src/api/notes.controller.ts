import {
  Body,
  BadRequestException,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { uid } from './request-utils';
import { NotesService } from '../bot/notes.service';
import { NotesRemovalService } from '../bot/notes-removal.service';
import { isKbId, type KbIdKind } from '../therapy/kb-ids';
import { TelegramAuthGuard } from './telegram-auth.guard';
import { SchemaNoteDto, ModeNoteDto, NoteFieldsDto } from './dto/notes.dto';

interface AuthRequest extends Request {
  webUser: { userId: bigint };
}

// Общие поля уже провалидированы DTO (@IsString/@MaxLength) — здесь только trim.
function trimFields(body: NoteFieldsDto) {
  return {
    triggers: body.triggers?.trim(),
    feelings: body.feelings?.trim(),
    thoughts: body.thoughts?.trim(),
    origins: body.origins?.trim(),
    healthyView: body.healthyView?.trim(),
    behavior: body.behavior?.trim(),
  };
}

// Id из пути — только справочный (как при записи, IsKbId в DTO).
function kbParam(kind: KbIdKind, id: string): string {
  if (!isKbId(kind, id)) throw new BadRequestException(`unknown ${kind} id`);
  return id;
}

// Карточки схем/режимов + доступ терапевта к карточкам клиента.
@Controller('api')
@UseGuards(TelegramAuthGuard)
export class NotesController {
  constructor(
    private readonly notesService: NotesService,
    private readonly removal: NotesRemovalService,
  ) {}

  @Get('schema-notes')
  async getSchemaNotes(@Req() req: AuthRequest) {
    return this.notesService.getSchemaNotes(uid(req));
  }

  @Post('schema-notes')
  async upsertSchemaNote(@Req() req: AuthRequest, @Body() body: SchemaNoteDto) {
    return this.notesService.upsertSchemaNote(
      uid(req),
      body.schemaId,
      {
        ...trimFields(body),
        reality: body.reality?.trim(),
      },
      body.clearFields,
    );
  }

  @Delete('schema-notes/:schemaId')
  async deleteSchemaNote(
    @Req() req: AuthRequest,
    @Param('schemaId') schemaId: string,
  ) {
    await this.removal.deleteSchemaNote(uid(req), kbParam('schema', schemaId));
    return { ok: true };
  }

  @Delete('mode-notes/:modeId')
  async deleteModeNote(
    @Req() req: AuthRequest,
    @Param('modeId') modeId: string,
  ) {
    await this.removal.deleteModeNote(uid(req), kbParam('mode', modeId));
    return { ok: true };
  }

  @Get('mode-notes')
  async getModeNotes(@Req() req: AuthRequest) {
    return this.notesService.getModeNotes(uid(req));
  }

  @Post('mode-notes')
  async upsertModeNote(@Req() req: AuthRequest, @Body() body: ModeNoteDto) {
    return this.notesService.upsertModeNote(
      uid(req),
      body.modeId,
      {
        ...trimFields(body),
        needs: body.needs?.trim(),
        modeFunction: body.modeFunction?.trim(),
        needsMet: body.needsMet?.trim(),
        alias: body.alias?.trim(),
        fear: body.fear?.trim(),
      },
      body.fillIfEmpty,
      body.clearFields,
    );
  }
}
// Маршруты therapy/client/:clientId/{schema,mode}-notes здесь были дублем
// therapy.controller (аудит 2026-07: жили обе реализации, отвечала therapy-
// версия, а therapistShareCards уважала только эта, мёртвая). Оставлена одна
// реализация в therapy.controller + privacy-проверка в client-data.service.
