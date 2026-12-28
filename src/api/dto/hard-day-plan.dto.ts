import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';
import { HARD_DAY_ACTION_IDS } from '../../../shared/src/path/hardDayActions';
import { DIARY_FIELD_MAX } from '../../utils/text-limits';

/** «Сохранить план»: что себе сказать и что сделать. */
export class HardDayPlanDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(DIARY_FIELD_MAX)
  phrase!: string;

  @IsArray()
  @ArrayMaxSize(HARD_DAY_ACTION_IDS.length)
  @IsIn(HARD_DAY_ACTION_IDS, { each: true })
  actions!: string[];
}
