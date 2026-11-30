// Шов «настоящий гард с опциями приложения → 429 на 4-й бесплатной брони».
import {
  Body,
  Controller,
  HttpCode,
  Post,
  type INestApplication,
} from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import type { PrismaService } from '../prisma/prisma.service';
import { throttlerOptions } from '../api/throttler-module-options';
import { UserThrottlerGuard } from '../api/throttler.guard';
import { INTRO_BOOK_LIMIT } from './intro-book-throttle';

@Controller('booking')
class ProbeController {
  @Post('book')
  @HttpCode(200)
  book(@Body() _b: { type?: string }) {
    return { ok: true };
  }
}

describe('троттлер intro: бесплатное знакомство с одного IP', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const prisma = {} as PrismaService;
    const moduleRef = await Test.createTestingModule({
      imports: [
        ThrottlerModule.forRootAsync({
          useFactory: () => throttlerOptions(prisma),
        }),
      ],
      controllers: [ProbeController],
      providers: [{ provide: APP_GUARD, useClass: UserThrottlerGuard }],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(() => app.close());

  const post = (type?: string) =>
    request(app.getHttpServer()).post('/booking/book').send({ type });

  it('четвёртая бесплатная бронь за сутки — 429, платная не затронута', async () => {
    for (let i = 0; i < INTRO_BOOK_LIMIT; i++) {
      expect((await post('INTRO_15')).status).toBe(200);
    }
    expect((await post('INTRO_15')).status).toBe(429);
    expect((await post()).status).toBe(429); // тип по умолчанию — тоже знакомство
    expect((await post('SESSION_50')).status).toBe(200);
  });
});
