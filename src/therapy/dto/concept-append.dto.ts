// @Type() (ниже) читает design-time метаданные через Reflect — полифилл
// нужен явно: в юнит-тесте DTO грузится без бутстрапа Nest.
import 'reflect-metadata';
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { IsKbId } from './kb-id.validator';
import { Type } from 'class-transformer';
import {
  ConceptAppendLinkDto,
  ConceptAppendSchemaLinkDto,
} from './concept-append-links.dto';
// Тело POST …/conceptualization/:clientId/append (#963); контракт — shared ConceptAppendBody, только id.
export class ConceptAppendDto {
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

  // без @ValidateNested + @Type whitelist не тронул бы лишние поля внутри связи
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => ConceptAppendLinkDto)
  modeLinks?: ConceptAppendLinkDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => ConceptAppendSchemaLinkDto)
  schemaLinks?: ConceptAppendSchemaLinkDto[];
}
