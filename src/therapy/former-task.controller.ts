import {
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { uid, parseId, type AuthRequest } from '../api/request-utils';
import { TelegramAuthGuard } from '../api/telegram-auth.guard';
import { PrismaService } from '../prisma/prisma.service';
import {
  removableTaskIds,
  removeFormerTherapistTask,
} from './former-therapist-task';

// Клиент убирает задания бывшего терапевта (К5 #1973): история остаётся по
// умолчанию, стереть насовсем — по кнопке «Убрать» после подтверждения.
@Controller('api/therapy')
@UseGuards(TelegramAuthGuard)
export class FormerTaskController {
  constructor(private readonly prisma: PrismaService) {}

  // Какие задания клиента можно стереть: назначены терапевтом, с которым связь закончилась.
  @Get('tasks/former')
  removableTasks(@Req() req: AuthRequest) {
    return removableTaskIds(this.prisma, uid(req));
  }

  // Тела нет — DTO не нужен; чужое, своё, задание живого терапевта и
  // несуществующее неразличимы → 403.
  @Delete('tasks/:id/former')
  async removeFormerTask(@Req() req: AuthRequest, @Param('id') id: string) {
    const taskId = parseId(id, { int32: true });
    if (!(await removeFormerTherapistTask(this.prisma, uid(req), taskId)))
      throw new ForbiddenException('Task not found or not yours');
    return { ok: true };
  }
}
