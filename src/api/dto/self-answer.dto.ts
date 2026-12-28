import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { DIARY_FIELD_MAX } from '../../utils/text-limits';

/** «Сказать это себе»: фраза и часть, которой отвечают. */
export class SelfAnswerDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(DIARY_FIELD_MAX)
  text!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  modeId?: string;
}
