import { IsString } from 'class-validator';

/**
 * DTO админ-эндпоинта фото (правило №6). Формат/размер `dataUri`
 * проверяет контроллер — здесь не дублируем.
 */
export class HeroPhotoDto {
  @IsString()
  dataUri!: string;
}
