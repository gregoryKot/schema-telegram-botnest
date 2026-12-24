import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { resolveSlotStep, saveSlotStep } from './slot-step';

@Injectable()
export class SlotStepService {
  constructor(private readonly prisma: PrismaService) {}

  resolve() {
    return resolveSlotStep(this.prisma);
  }

  save(stepMin: number) {
    return saveSlotStep(this.prisma, stepMin);
  }
}
