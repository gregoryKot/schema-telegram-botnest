import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { Throttle } from '@nestjs/throttler';
import { uid, parseId as parseIdShared } from '../api/request-utils';
import { parseClientId } from '../api/parse-user-id';
import { TelegramAuthGuard } from '../api/telegram-auth.guard';
import { ClientRefGuard } from './client-ref.guard';
import { PathTemplatesService } from './path-templates.service';
import { AccountService } from '../bot/account.service';
import {
  CreatePathTemplateDto,
  RenamePathTemplateDto,
} from './dto/path-template.dto';

interface AuthRequest extends Request {
  webUser: { userId: bigint };
}

// Личные шаблоны пути — только терапевту и только свои; чужой id — 404, как несуществующий.
@Controller('api/therapy/path-templates')
@UseGuards(TelegramAuthGuard, ClientRefGuard)
export class PathTemplatesController {
  constructor(
    private readonly templates: PathTemplatesService,
    private readonly accountService: AccountService,
  ) {}

  @Get()
  async list(@Req() req: AuthRequest) {
    const tid = await this.therapist(req);
    return { templates: await this.templates.list(tid) };
  }

  // Строит структуру из пути клиента и пишет до 3 КБ шифртекста — окно на зациклившегося клиента.
  @Throttle({ long: { limit: 60, ttl: 3_600_000 } })
  @Post()
  async create(@Req() req: AuthRequest, @Body() body: CreatePathTemplateDto) {
    const tid = await this.therapist(req);
    try {
      return await this.templates.createFromPath(
        tid,
        parseClientId(body.clientId),
        body.name.trim(),
      );
    } catch (e: unknown) {
      if (e instanceof Error && e.message === 'No active relation')
        throw new ForbiddenException('No active relation with this client');
      throw e;
    }
  }

  @Patch(':id')
  async rename(
    @Req() req: AuthRequest,
    @Param('id') id: string,
    @Body() body: RenamePathTemplateDto,
  ) {
    const tid = await this.therapist(req);
    return this.templates.rename(
      tid,
      parseIdShared(id, { int32: true }),
      body.name.trim(),
    );
  }

  @Delete(':id')
  async remove(@Req() req: AuthRequest, @Param('id') id: string) {
    const tid = await this.therapist(req);
    await this.templates.remove(tid, parseIdShared(id, { int32: true }));
  }

  private async therapist(req: AuthRequest): Promise<bigint> {
    const role = await this.accountService.getUserRole(uid(req));
    if (role !== 'THERAPIST') throw new ForbiddenException('Therapist only');
    return uid(req);
  }
}
