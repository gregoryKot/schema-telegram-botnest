import { IsIn, IsInt } from 'class-validator';
import { SLOT_STEP_OPTIONS } from './slot-step';

/** PUT /api/booking/admin/slot-step — шаг начала слотов, минуты. */
export class SetSlotStepDto {
  @IsInt()
  @IsIn([...SLOT_STEP_OPTIONS])
  stepMin!: number;
}
