import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { uid, parseId } from './request-utils';
import type { AuthRequest } from './request-utils';
import { RequestKey } from './request-key';
import { TelegramAuthGuard } from './telegram-auth.guard';
import { DiaryService } from '../bot/diary.service';
import { NotesRemovalService } from '../bot/notes-removal.service';
import { TherapyTasksService } from '../therapy/therapy-tasks.service';
import { SchemaDiaryDto, ModeDiaryDto } from './dto/diary-entries.dto';
import { GratitudeDiaryDto } from './dto/gratitude-diary.dto';
import { DIARY_KINDS, type DiaryKind } from '../bot/diary-page';
import { isCalendarDay } from '../utils/calendar-day';

const id32 = (raw: string) => parseId(raw, { int32: true });

@Controller('api/diary')
@UseGuards(TelegramAuthGuard)
export class DiaryController {
  private readonly logger = new Logger(DiaryController.name);

  constructor(
    private readonly diaryService: DiaryService,
    private readonly tasksService: TherapyTasksService,
    private readonly notesRemoval: NotesRemovalService,
  ) {}

  @Get('count')
  getDiaryCount(@Req() req: AuthRequest) {
    return this.diaryService.countDiaryEntries(uid(req));
  }

  // «Записи» → «Показать ещё» (R6): страница старше записи `before`.
  @Get('page/:kind')
  getDiaryPage(
    @Req() req: AuthRequest,
    @Param('kind') kind: string,
    @Query('before') before?: string,
  ) {
    if (!DIARY_KINDS.includes(kind as DiaryKind))
      throw new BadRequestException('Invalid kind');
    const cursor = before === undefined ? undefined : id32(before);
    return this.diaryService.getDiaryPage(uid(req), kind as DiaryKind, cursor);
  }

  // ─── Schema Diary ─────────────────────────────────────────────────────────
  @Get('schema')
  getSchemaDiary(@Req() req: AuthRequest) {
    return this.diaryService.getSchemaDiaryEntries(uid(req));
  }

  @Post('schema')
  async createSchemaDiary(
    @Req() req: AuthRequest,
    @Body() body: SchemaDiaryDto,
    @RequestKey() key?: string,
  ) {
    if (!body.trigger?.trim())
      throw new BadRequestException('trigger required');
    const entry = await this.diaryService.createSchemaDiaryEntry(
      uid(req),
      body,
      key,
    );
    this.tasksService
      .checkStreakTasks(uid(req))
      .catch((err) => this.logger.error('checkStreakTasks failed', err));
    return entry;
  }

  // Одна запись по id — её открывает «Мой путь».
  @Get('schema/:id')
  getSchemaDiaryEntry(@Req() req: AuthRequest, @Param('id') id: string) {
    return this.diaryService.getSchemaDiaryEntry(uid(req), id32(id));
  }

  @Delete('schema/:id')
  async deleteSchemaDiary(@Req() req: AuthRequest, @Param('id') id: string) {
    return this.tasksService.removeWithStreakRecount(uid(req), () =>
      this.diaryService.deleteSchemaDiaryEntry(uid(req), id32(id)),
    );
  }

  // ─── Mode Diary ───────────────────────────────────────────────────────────

  @Get('mode')
  getModeDiary(@Req() req: AuthRequest) {
    return this.diaryService.getModeDiaryEntries(uid(req));
  }

  @Post('mode')
  async createModeDiary(
    @Req() req: AuthRequest,
    @Body() body: ModeDiaryDto,
    @RequestKey() key?: string,
  ) {
    if (!body.modeId?.trim()) throw new BadRequestException('modeId required');
    if (!body.situation?.trim())
      throw new BadRequestException('situation required');
    const entry = await this.diaryService.createModeDiaryEntry(
      uid(req),
      body,
      key,
    );
    this.tasksService
      .checkStreakTasks(uid(req))
      .catch((err) => this.logger.error('checkStreakTasks failed', err));
    return entry;
  }

  @Get('mode/:id')
  getModeDiaryEntry(@Req() req: AuthRequest, @Param('id') id: string) {
    return this.diaryService.getModeDiaryEntry(uid(req), id32(id));
  }

  @Delete('mode/:id')
  async deleteModeDiary(@Req() req: AuthRequest, @Param('id') id: string) {
    const entry = await this.diaryService.getModeDiaryEntry(uid(req), id32(id));
    // Вклад «Что случилось» уходит из карточки первым: упадёт — запись цела.
    if (entry.fromCase)
      await this.notesRemoval.withdrawCaseContribution(
        uid(req),
        entry.modeId,
        entry,
      );
    return this.tasksService.removeWithStreakRecount(uid(req), () =>
      this.diaryService.deleteModeDiaryEntry(uid(req), id32(id)),
    );
  }

  // ─── Gratitude Diary ──────────────────────────────────────────────────────

  @Get('gratitude')
  getGratitudeDiary(@Req() req: AuthRequest) {
    return this.diaryService.getGratitudeDiaryEntries(uid(req));
  }

  @Post('gratitude')
  async createGratitudeDiary(
    @Req() req: AuthRequest,
    @Body() body: GratitudeDiaryDto,
  ) {
    if (!isCalendarDay(body.date))
      throw new BadRequestException('Invalid date');
    const entry = await this.diaryService.upsertGratitudeDiaryEntry(
      uid(req),
      body.date,
      body.items,
      body.base,
    );
    this.tasksService
      .checkStreakTasks(uid(req))
      .catch((err) => this.logger.error('checkStreakTasks failed', err));
    return entry;
  }

  @Get('gratitude/:id')
  getGratitudeDiaryEntry(@Req() req: AuthRequest, @Param('id') id: string) {
    return this.diaryService.getGratitudeDiaryEntry(uid(req), id32(id));
  }

  @Delete('gratitude/:id')
  async deleteGratitudeDiary(@Req() req: AuthRequest, @Param('id') id: string) {
    return this.tasksService.removeWithStreakRecount(uid(req), () =>
      this.diaryService.deleteGratitudeDiaryEntry(uid(req), id32(id)),
    );
  }
}
