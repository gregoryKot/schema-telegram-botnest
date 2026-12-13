import { IsString, Matches, MaxLength } from 'class-validator';
import { OWN_TEMPLATE_NAME_MAX } from '../path-template.types';

export class CreatePathTemplateDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(OWN_TEMPLATE_NAME_MAX)
  name!: string;

  // Строка цифр, как ClientIdField: минус — у офлайн-клиента; код карточки
  // до валидации меняет ClientRefGuard.
  @IsString()
  @Matches(/^-?\d{1,19}$/)
  @MaxLength(20)
  clientId!: string;
}

export class RenamePathTemplateDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(OWN_TEMPLATE_NAME_MAX)
  name!: string;
}
