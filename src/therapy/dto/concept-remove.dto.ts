import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { IsKbId } from './kb-id.validator';

// Тело POST …/conceptualization/:clientId/remove (контракт — shared ConceptRemoveBody); те же списки наследует ConceptAppendDto.
export class ConceptRemoveDto {
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(40)
  @IsString({ each: true })
  @MaxLength(64, { each: true })
  @IsKbId('modeOrCustom', { each: true })
  modeIds?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(40)
  @IsString({ each: true })
  @MaxLength(64, { each: true })
  @IsKbId('schema', { each: true })
  schemaIds?: string[];

  @IsOptional()
  @IsArray()
  @IsKbId('concern', { each: true })
  @IsString({ each: true })
  @MaxLength(64, { each: true })
  @ArrayMaxSize(20) // запросов в справочнике 15
  concernIds?: string[];
}
