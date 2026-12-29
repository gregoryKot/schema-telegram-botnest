import { IsIn } from 'class-validator';

/** Ответ на вопрос до создания аккаунта; личность сюда не входит — она в подписанной куке. */
export class FirstLoginDto {
  @IsIn(['new', 'telegram'])
  answer!: 'new' | 'telegram';
}
