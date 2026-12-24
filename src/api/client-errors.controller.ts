import { Body, Controller, HttpCode, Logger, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { ClientErrorDto } from './dto/client-error.dto';
import { buildClientErrorDetail } from './client-error-detail';
import { ClientErrorLogGate } from './client-error-log-gate';
import { ClientErrorDigest } from './client-errors-digest';
import { AnalyticsService } from '../analytics/analytics.service';
import { classifyClientErrorSection } from '../utils/client-error-section';
import { classifyClientErrorSide } from '../utils/client-error-side';
import { buildClientErrorDmEntry } from './client-error-dm-entry';

// Без auth-гарда (краш бывает и до входа), лимит по IP. Первый аргумент лога постоянен, без клиентского, детали —
// вторым, URL через stripUrlSecrets; warn, а не error (error уходит в DM); свободного текста в событии нет (№7).

@Controller('api')
export class ClientErrorsController {
  private readonly logger = new Logger('ClientError');
  private readonly gate = new ClientErrorLogGate();
  private readonly digest = new ClientErrorDigest();

  constructor(private readonly analytics: AnalyticsService) {}

  @Post('client-errors')
  @HttpCode(204)
  report(@Body() body: ClientErrorDto, @Req() req: Request): void {
    // body.source (enum DTO) и section (канонический бакет из allow-list
    // classifyClientErrorSection, НЕ свободный текст body.section) —
    // единственное влияние клиента на первый аргумент, и оба из белого
    // списка (инвариант H0/H6 выше не нарушен): лог сразу отличает «упал вход»
    // от «упал дневник».
    const section = classifyClientErrorSection(body.section);
    const side = classifyClientErrorSide({
      section,
      message: body.message,
      hasStack: !!(body.stack || body.componentStack),
    });
    this.digest.note({
      section,
      side,
      entry: buildClientErrorDmEntry(body, new Date()),
    });
    const verdict = this.gate.take(
      `${body.source}|${section}|${req.ip ?? 'no-ip'}`,
    );
    if (verdict.kind === 'repeat') return;
    const { repeats } = verdict;
    if (verdict.kind === 'full') {
      this.logger.warn(
        `[client:${body.source}/${section}] ошибка фронтенда (детали в логах)`,
        buildClientErrorDetail(body, repeats),
      );
    }
    void this.analytics.track(null, 'client_error', {
      source: body.source,
      section,
      side: side.ours ? 'ours' : 'theirs',
      cause: side.cause,
      ...(repeats > 0 && { suppressed: repeats }),
      ...(verdict.kind === 'unlogged' && { unlogged: true }),
    });
  }
}
