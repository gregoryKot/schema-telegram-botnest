import {
  Controller,
  Get,
  NotFoundException,
  Req,
  UseGuards,
} from '@nestjs/common';
import { uid, type AuthRequest } from '../api/request-utils';
import { TelegramAuthGuard } from '../api/telegram-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import { findClientPath } from './client-path';

// Путь терапии для клиента (#1522): только чтение, своё — по userId из гварда. Отдельный контроллер:
// TherapyPathController — только для терапевта.
@Controller('api/therapy')
@UseGuards(TelegramAuthGuard)
export class ClientPathController {
  constructor(private readonly prisma: PrismaService) {}

  // Нет связи, пути или показ выключен — 404 (клиенту всё равно, по какой из причин).
  @Get('my-path')
  async getMyPath(@Req() req: AuthRequest) {
    const view = await findClientPath(this.prisma, uid(req));
    if (!view) throw new NotFoundException('Therapy path is not shown');
    return view;
  }
}
