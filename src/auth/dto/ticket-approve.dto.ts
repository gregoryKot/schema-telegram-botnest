import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { UserCodeDto } from './login-ticket.dto';

// Подтверждение привязки: код переносимого аккаунта, если у него включена 2FA.
export class ApproveTicketDto extends UserCodeDto {
  @IsOptional()
  @IsString()
  @Matches(/^[0-9A-Za-z]{6,10}$/)
  @MaxLength(10)
  sourceCode?: string;
}
