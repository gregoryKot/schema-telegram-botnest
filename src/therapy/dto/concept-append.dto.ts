// @Type() (ниже) читает design-time метаданные через Reflect — полифилл
// нужен явно: в юнит-тесте DTO грузится без бутстрапа Nest.
import 'reflect-metadata';
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  ValidateNested,
} from 'class-validator';
import { ConceptRemoveDto } from './concept-remove.dto';
import { Type } from 'class-transformer';
import {
  ConceptAppendLinkDto,
  ConceptAppendSchemaLinkDto,
} from './concept-append-links.dto';
// Списки id — общие с «убрать» (ConceptRemoveDto). Тело POST …/conceptualization/:clientId/append (#963); контракт — shared ConceptAppendBody, только id.
export class ConceptAppendDto extends ConceptRemoveDto {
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
