import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { IsCalendarDay } from '../../utils/calendar-day';
import {
  PATH_CRITERIA_MAX,
  PATH_PHASES_MAX,
  PATH_PHASE_GOAL_MAX,
  PATH_PHASE_NAME_MAX,
  PATH_PHASE_NOTE_MAX,
  PATH_PHASE_WEEKS_MAX,
  PATH_TEMPLATE_ID_MAX,
  PATH_SEED_ITEMS_MAX,
} from '../therapy-path.types';
import { PLAN_ITEM_TEXT_MAX } from '../../utils/text-limits';
import { PLAN_RUBRICS } from '../therapy-plan.types';
import { GUIDE_ADDRESS_MAX, IsGuideAddress } from './guide-address.validator';

const INT32_MAX = 2_147_483_647;
// id шаблона и его фазы — слаг из shared/src/therapy/path/templates.
const SLUG = /^[a-z0-9][a-z0-9_-]*$/i;

/** Фаза к созданию; сервер шаблонов не знает — проверяет форму и потолки. */
export class PathPhaseDraftDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(PATH_PHASE_NAME_MAX)
  name!: string;

  @ValidateIf((o: PathPhaseDraftDto) => o.goal != null)
  @IsString()
  @MaxLength(PATH_PHASE_GOAL_MAX)
  goal?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(PATH_PHASE_WEEKS_MAX)
  weeks?: number | null;
  @ValidateIf((o: PathPhaseDraftDto) => o.templatePhaseId != null)
  @IsString()
  @MaxLength(PATH_TEMPLATE_ID_MAX)
  @Matches(SLUG)
  templatePhaseId?: string | null;
}

/** Дело «на сессию», создаваемое вместе с путём. */
export class PathSeedItemDto {
  @IsString()
  @IsIn(PLAN_RUBRICS)
  rubric!: string;

  @IsString()
  @Matches(/\S/)
  @MaxLength(PLAN_ITEM_TEXT_MAX)
  text!: string;

  @IsOptional()
  @IsString()
  @MaxLength(GUIDE_ADDRESS_MAX)
  @IsGuideAddress()
  sourceAddress?: string;
}

export class CreatePathDto {
  @IsString()
  @MaxLength(10)
  @IsCalendarDay()
  startDate!: string;

  @ValidateIf((o: CreatePathDto) => o.templateId != null)
  @IsString()
  @MaxLength(PATH_TEMPLATE_ID_MAX)
  @Matches(SLUG)
  templateId?: string | null;

  // Личный шаблон терапевта: фазы берутся из него, `phases` игнорируются.
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(INT32_MAX)
  ownTemplateId?: number;

  @ValidateIf((o: CreatePathDto) => o.ownTemplateId == null)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(PATH_PHASES_MAX)
  @ValidateNested({ each: true })
  @Type(() => PathPhaseDraftDto)
  phases!: PathPhaseDraftDto[];

  // Старт фазы и первые дела — в той же транзакции, что и путь.
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(PATH_PHASES_MAX - 1)
  startPhase?: number;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(PATH_SEED_ITEMS_MAX)
  @ValidateNested({ each: true })
  @Type(() => PathSeedItemDto)
  items?: PathSeedItemDto[];

  @IsOptional()
  @IsBoolean()
  replace?: boolean;
}

export class UpdatePathDto {
  @IsString()
  @MaxLength(10)
  @IsCalendarDay()
  startDate!: string;
}

/** «Показать клиенту» путь: строка «true» или пустое тело — 400 (правило №6). */
export class PathShownDto {
  @IsBoolean()
  shown!: boolean;
}

export class UpdatePathPhaseDto {
  @IsOptional()
  @IsString()
  @Matches(/\S/)
  @MaxLength(PATH_PHASE_NAME_MAX)
  name?: string;

  // null у goal, note и дней стирает значение.
  @ValidateIf((o: UpdatePathPhaseDto) => o.goal != null)
  @IsString()
  @MaxLength(PATH_PHASE_GOAL_MAX)
  goal?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(PATH_PHASE_WEEKS_MAX)
  weeks?: number | null;

  @ValidateIf((o: UpdatePathPhaseDto) => o.note != null)
  @IsString()
  @MaxLength(PATH_PHASE_NOTE_MAX)
  note?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(PATH_CRITERIA_MAX)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(INT32_MAX, { each: true })
  criteriaDone?: number[];

  @ValidateIf((o: UpdatePathPhaseDto) => o.startedAt != null)
  @IsString()
  @MaxLength(10)
  @IsCalendarDay()
  startedAt?: string | null;

  @ValidateIf((o: UpdatePathPhaseDto) => o.endedAt != null)
  @IsString()
  @MaxLength(10)
  @IsCalendarDay()
  endedAt?: string | null;
}

export class AdvancePathPhaseDto {
  @IsString()
  @MaxLength(10)
  @IsCalendarDay()
  date!: string;
}

export class ReorderPathPhasesDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(PATH_PHASES_MAX)
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  @Max(INT32_MAX, { each: true })
  ids!: number[];
}
