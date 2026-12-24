// Браузерные пути входа не одобряют билет молча (иначе device-code phishing: код в `?ticket=` подставит любой):
// вошедшего уводим на `/auth/confirm`, билет одобряется только явным действием своей сессией.
import {
  Controller,
  HttpCode,
  Post,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';
import { PersistentThrottleLimit } from '../api/persistent-throttle-limit';
import { CODE_THROTTLE } from './auth-throttles';
import type { Request } from 'express';
import { JwtAuthGuard } from './jwt.guard';
import { LoginTicketService } from './login-ticket/login-ticket.service';
import { UserCodeDto } from './dto/login-ticket.dto';
import { requireCsrf } from './auth-http.util';
import { SecurityLogService } from './security-log.service';
import {
  TicketDeviceService,
  type LoginTicketPreview,
} from './login-ticket/ticket-device';

@Controller('api/auth/ticket')
export class AuthLoginConfirmController {
  constructor(
    private readonly tickets: LoginTicketService,
    private readonly securityLog: SecurityLogService,
    private readonly device: TicketDeviceService,
  ) {}

  // S9: экран сверки показывает, какое устройство и когда просило вход;
  // мёртвый, чужой по intent или неизвестный код — 404 без подробностей.
  @Post('login-preview')
  @UseGuards(JwtAuthGuard)
  @PersistentThrottleLimit(CODE_THROTTLE)
  @HttpCode(200)
  loginPreview(
    @Body() body: UserCodeDto,
    @Req() req: Request,
  ): Promise<LoginTicketPreview> {
    requireCsrf(req, 'ticket/login-preview', this.securityLog);
    return this.device.preview(body.code);
  }

  // «Да, это я»: одобрить вход в контейнер, начавший его у себя. Хозяином
  // становится сессия, которая жмёт кнопку, — не тот, кто выписал билет.
  @Post('confirm-login')
  @UseGuards(JwtAuthGuard)
  @PersistentThrottleLimit(CODE_THROTTLE)
  @HttpCode(200)
  async confirmLogin(
    @Body() body: UserCodeDto,
    @Req() req: Request,
  ): Promise<{ ok: boolean }> {
    requireCsrf(req, 'ticket/confirm-login', this.securityLog);
    // approveLoginIfPossible, а не approveLogin: мёртвый/чужой код не должен
    // отдавать 400 в браузер — экран покажет «код не найден» по ok:false.
    const ok = await this.tickets.approveLoginIfPossible(
      body.code,
      req.webUser!.userId,
    );
    return { ok };
  }

  // «Это не я»: человек не начинал вход в приложении — гасим билет, чтобы
  // ждущий опросом контейнер получил отказ, а не завис до истечения.
  @Post('deny-login')
  @UseGuards(JwtAuthGuard)
  @PersistentThrottleLimit(CODE_THROTTLE)
  @HttpCode(200)
  async denyLogin(
    @Body() body: UserCodeDto,
    @Req() req: Request,
  ): Promise<{ ok: boolean }> {
    requireCsrf(req, 'ticket/deny-login', this.securityLog);
    // Мёртвый код гасить нечего — deny бросит, Nest вернёт 400, а экран всё
    // равно покажет «доступ никто не получил». Живой билет гасится и ждущий
    // контейнер получает отказ. Молча тут ничего не глотаем.
    await this.tickets.deny(body.code);
    return { ok: true };
  }
}
