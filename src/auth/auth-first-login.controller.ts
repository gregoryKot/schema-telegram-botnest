import { Body, Controller, HttpCode, Post, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { PersistentThrottleLimit } from '../api/persistent-throttle-limit';
import { requireCsrf, setRefreshCookie } from './auth-http.util';
import { CODE_THROTTLE } from './auth-throttles';
import { FirstLoginDto } from './dto/first-login.dto';
import { FirstLoginService } from './first-login/first-login.service';
import { loginNextPath } from './login-next';
import { SecurityLogService } from './security-log.service';

export interface FirstLoginResponse {
  /** Куда идти дальше; null — аккаунт не создан, вход нужно привязать в Telegram. */
  next: string | null;
  accessToken?: string;
  expiresIn?: number;
}

// Ответ на «впервые здесь?». Без сессии: доказательство — подписанная одноразовая кука
// (first-login/), поэтому requireCsrf. Повтор и просрочка — 410, аккаунта нет.
@Controller('api/auth')
export class AuthFirstLoginController {
  constructor(
    private readonly firstLogin: FirstLoginService,
    private readonly securityLog: SecurityLogService,
  ) {}

  @Post('first-login')
  @PersistentThrottleLimit(CODE_THROTTLE)
  @HttpCode(200)
  async answer(
    @Body() dto: FirstLoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<FirstLoginResponse> {
    requireCsrf(req, 'first-login', this.securityLog);
    if (dto.answer === 'telegram') {
      await this.firstLogin.declineNew(req, res);
      return { next: null };
    }
    const done = await this.firstLogin.createNew(req, res);
    const next = loginNextPath(done.outcome, done.ticketCode);
    if (done.outcome.kind !== 'tokens') return { next };
    const { accessToken, refreshToken, expiresIn } = done.outcome.tokens;
    const crossSite = done.provider === 'max'; // как в max/webapp: мини-приложение в iframe
    setRefreshCookie(res, refreshToken, 30 * 24 * 3600, crossSite);
    return { next, accessToken, expiresIn };
  }
}
