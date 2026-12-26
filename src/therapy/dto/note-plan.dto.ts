import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { PLAN_ITEM_TEXT_MAX } from '../../utils/text-limits';
import { WORK_ITEMS_MAX } from '../session-work';
import { PLAN_RUBRICS } from '../therapy-plan.types';
import { GUIDE_ADDRESS_MAX, IsGuideAddress } from './guide-address.validator';
import { PlanItemIds } from './plan-item-ids';

/** Техника из «Что делали» заготовкой пункта плана: названия знает только фронт. */
export class NotePlanTechniqueDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @MaxLength(PLAN_ITEM_TEXT_MAX)
  text!: string;

  @IsString()
  @MaxLength(GUIDE_ADDRESS_MAX)
  @Matches(/^technique:/)
  @IsGuideAddress()
  sourceAddress!: string;

  @IsString()
  @IsIn(PLAN_RUBRICS)
  rubric!: string;
}

/** Связь записи сессии с планом: отмеченные пункты и техники записи. */
export class NotePlanDto {
  @PlanItemIds() planItemIds?: number[];

  /** Отмеченные сделанными. */
  @PlanItemIds() donePlanItemIds?: number[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(WORK_ITEMS_MAX)
  @ValidateNested({ each: true })
  @Type(() => NotePlanTechniqueDto)
  planTechniques?: NotePlanTechniqueDto[];
}
