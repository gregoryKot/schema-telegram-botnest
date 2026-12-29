// Незнакомый вход на сайт не создаёт аккаунт молча: сперва вопрос «впервые здесь или уже есть
// записи в Telegram?». Иначе человек из Telegram попадал в новый пустой аккаунт вместо своего.
import { GoneException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import type { Request, Response } from 'express';
import { AnalyticsService } from '../../analytics/analytics.service';
import type { FirstLoginAnswer } from '../../analytics/login-first-choice.constants';
import { PrismaService } from '../../prisma/prisma.service';
import { parseStartParam } from '../../../shared/src/host/startParam';
import { AuthFlowService, type SignInOutcome } from '../auth-flow.service';
import { getCookie } from '../auth-http.util';
import { clearOAuthCookie, setOAuthCookie } from '../oauth-host';
import {
  isKnownLogin,
  loginOauthOutcome,
  reportOauthLogin,
} from '../oauth-login.report';
import type { ProviderIdentity } from '../providers/types';
import {
  FIRST_LOGIN_COOKIE,
  FIRST_LOGIN_TTL_S,
  readPendingLogin,
  signPendingLogin,
  type FirstLoginProvider,
  type PendingLogin,
} from './first-login.cookie';

export type FirstLoginResult = PendingLogin & {
  outcome: Exclude<SignInOutcome, { kind: 'merge' }>;
};

@Injectable()
export class FirstLoginService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly flow: AuthFlowService,
    private readonly analytics: AnalyticsService,
  ) {}

  /** Отложить создание аккаунта: личность — в подписанную куку, одноразовый номер — в базу. */
  async ask(res: Response, pending: PendingLogin): Promise<void> {
    const now = Date.now();
    await this.prisma.firstLoginNonce.deleteMany({
      where: { expiresAt: { lt: new Date(now) } },
    });
    const id = randomBytes(24).toString('hex');
    await this.prisma.firstLoginNonce.create({
      data: { id, expiresAt: new Date(now + FIRST_LOGIN_TTL_S * 1000) },
    });
    const token = signPendingLogin(this.secret(), id, pending);
    // MAX держит мини-приложение в iframe: lax-куку браузер оттуда не пошлёт.
    const crossSite = pending.provider === 'max';
    setOAuthCookie(res, FIRST_LOGIN_COOKIE, token, crossSite);
    this.track(pending.provider, 'asked');
  }

  /**
   * Мини-приложение MAX открыто ссылкой входа на САЙТ (`startapp=login_<код>`, внутри подписи),
   * а личность незнакомая: это вход на сайт, и вопрос тот же. Обычный запуск из MAX не трогаем.
   */
  async askMaxSiteLogin(
    res: Response,
    max: ProviderIdentity & { startParam?: string },
  ): Promise<boolean> {
    const { startParam, ...identity } = max;
    if (parseStartParam(startParam)?.kind !== 'login') return false;
    if (await isKnownLogin(this.prisma, 'max', identity.providerId))
      return false;
    await this.ask(res, { provider: 'max', identity, ticketCode: null });
    return true;
  }

  /** «Впервые»: создать аккаунт и войти. Номер гасится ДО создания — повтор получит 410. */
  async createNew(req: Request, res: Response): Promise<FirstLoginResult> {
    const pending = await this.claim(req, res);
    const { provider, identity } = pending;
    const outcome = await this.flow.signInOrLinkOrMerge(provider, identity, {
      linkUserId: null,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
    });
    if (outcome.kind === 'merge') throw new GoneException();
    const signedUp = loginOauthOutcome(outcome.kind, false, false);
    reportOauthLogin(this.analytics, provider, signedUp);
    this.track(provider, 'new');
    return { ...pending, outcome };
  }

  /** «Уже есть записи в Telegram»: аккаунт не создаём, вопрос закрыт. */
  async declineNew(req: Request, res: Response): Promise<void> {
    const { provider } = await this.claim(req, res);
    this.track(provider, 'telegram');
  }

  private async claim(req: Request, res: Response) {
    const pending = readPendingLogin(
      this.secret(),
      getCookie(req, FIRST_LOGIN_COOKIE),
    );
    clearOAuthCookie(res, FIRST_LOGIN_COOKIE, pending?.provider === 'max');
    // Удаление и есть проверка: из двух одновременных ответов строку заберёт один.
    const claimed = pending
      ? await this.prisma.firstLoginNonce.deleteMany({
          where: { id: pending.nonce, expiresAt: { gte: new Date() } },
        })
      : { count: 0 };
    if (!pending || claimed.count === 0)
      throw new GoneException('Вопрос о первом входе устарел');
    return pending;
  }

  private secret(): string {
    return this.config.getOrThrow<string>('JWT_SECRET');
  }

  private track(provider: FirstLoginProvider, answer: FirstLoginAnswer): void {
    void this.analytics.track(null, 'login_first_choice', { provider, answer });
  }
}
