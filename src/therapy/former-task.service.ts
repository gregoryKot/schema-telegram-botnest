import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  removableTaskIds,
  removeFormerTherapistTask,
} from './former-therapist-task';

@Injectable()
export class FormerTaskService {
  constructor(private readonly prisma: PrismaService) {}

  removableIds(userId: bigint) {
    return removableTaskIds(this.prisma, userId);
  }

  remove(userId: bigint, taskId: number) {
    return removeFormerTherapistTask(this.prisma, userId, taskId);
  }
}
