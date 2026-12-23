// Событие вебхука MAX (объект Update, dev.max.ru/docs-api/objects/Update) —
// только поля, которые читаем: остальное срезает whitelist пайпа.
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

// Сообщение в MAX — до 4000 знаков. Запас впятеро: отказ по длине отнял бы
// карточку у человека, а верх тела держит BODY_LIMIT.
const TEXT_MAX = 20_000;

class MaxSenderDto {
  @IsInt()
  user_id!: number;

  @IsOptional()
  @IsBoolean()
  is_bot?: boolean;
}

class MaxRecipientDto {
  /** 'dialog' | 'chat' | 'channel'. */
  @IsString()
  @MaxLength(32)
  chat_type!: string;
}

class MaxBodyDto {
  @IsOptional()
  @IsString()
  @MaxLength(TEXT_MAX)
  text?: string | null;
}

class MaxMessageDto {
  /** Нет у постов канала. */
  @IsOptional()
  @ValidateNested()
  @Type(() => MaxSenderDto)
  sender?: MaxSenderDto | null;

  @ValidateNested()
  @Type(() => MaxRecipientDto)
  recipient!: MaxRecipientDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => MaxBodyDto)
  body?: MaxBodyDto | null;
}

export class MaxUpdateDto {
  @IsString()
  @MaxLength(64)
  update_type!: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => MaxMessageDto)
  message?: MaxMessageDto | null;
}
