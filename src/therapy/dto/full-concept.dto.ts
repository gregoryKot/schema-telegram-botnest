// Тело PUT /api/therapy/full-concept/:clientId (правило №6). Белый список полей
// и все пределы документа — shared/src/therapy/fullConcept/model.ts.
import {
  IsISO8601,
  MaxLength,
  registerDecorator,
  ValidateIf,
  type ValidationArguments,
} from 'class-validator';
import { parseFullConceptPatch } from '../../../shared/src/therapy/fullConcept/model';
import type { FullConceptDoc } from '../../../shared/src/therapy/fullConcept/types';

/** Главы по форме и в пределах; в сообщении об отказе — путь поля, без содержимого. */
function IsFullConceptPatch(): PropertyDecorator {
  return (target, propertyName) =>
    registerDecorator({
      name: 'isFullConceptPatch',
      target: target.constructor,
      propertyName: propertyName as string,
      validator: {
        validate: (value: unknown) => parseFullConceptPatch(value).ok,
        defaultMessage: (args?: ValidationArguments) => {
          const result = parseFullConceptPatch(args?.value);
          return `поле не по форме или длиннее предела: ${result.ok ? '' : result.path}`;
        },
      },
    });
}

export class FullConceptSaveDto {
  /** Версия, с которой начата правка; null — документа ещё не было. */
  @ValidateIf((_, value) => value !== null)
  @IsISO8601()
  @MaxLength(40)
  baseVersion!: string | null;

  @IsFullConceptPatch()
  patch!: FullConceptDoc;
}
