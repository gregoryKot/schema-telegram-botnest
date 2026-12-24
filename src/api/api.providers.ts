// Провайдеры ApiModule (вынесены из api.module.ts, правило №10).
import { ChildhoodService } from './childhood.service';
import { DbPingService } from './db-ping.service';
import { TelegramAuthGuard } from './telegram-auth.guard';
import { UserFlagsService } from './user-flags.service';

export const API_PROVIDERS = [
  TelegramAuthGuard,
  UserFlagsService,
  DbPingService,
  ChildhoodService,
];
