// Код и тело ответа доменных ошибок сквозь HTTP и общий фильтр — те же, что
// раньше собирали контроллеры сравнением текста.
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { TelegramAuthGuard } from '../api/telegram-auth.guard';
import { AccountService } from '../bot/account.service';
import { GenericExceptionFilter } from '../prisma/prisma-exception.filter';
import { ClientRefGuard } from './client-ref.guard';
import { ModeMapsController } from './mode-maps.controller';
import { ModeMapsService } from './mode-maps.service';
import {
  AlreadyConnectedError,
  NoActiveRelationError,
  TooManyInvitesError,
} from './therapy-errors';
import { TherapyClientDataService } from './therapy-client-data.service';
import { TherapyController } from './therapy.controller';

describe('доменные ошибки therapy → HTTP', () => {
  let app: INestApplication<App>;
  const clientData = { getClientData: jest.fn() };
  const modeMaps = { listModeMaps: jest.fn() };

  beforeAll(async () => {
    const mod = await Test.createTestingModule({
      controllers: [TherapyController, ModeMapsController],
      providers: [
        { provide: TherapyClientDataService, useValue: clientData },
        { provide: ModeMapsService, useValue: modeMaps },
        {
          provide: AccountService,
          useValue: { getUserRole: () => Promise.resolve('THERAPIST') },
        },
      ],
    })
      .overrideGuard(TelegramAuthGuard)
      .useValue({
        canActivate: (ctx: {
          switchToHttp: () => { getRequest: () => { webUser?: unknown } };
        }) => {
          ctx.switchToHttp().getRequest().webUser = { userId: 1n };
          return true;
        },
      })
      .overrideGuard(ClientRefGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = mod.createNestApplication();
    app.useGlobalFilters(new GenericExceptionFilter());
    await app.init();
  });

  afterAll(() => app.close());

  it('ручка без своего catch: чужой клиент → 403 с текстом', async () => {
    clientData.getClientData.mockRejectedValue(new NoActiveRelationError());
    const res = await request(app.getHttpServer())
      .get('/api/therapy/client-data/5')
      .expect(403);
    expect(res.body).toEqual({
      statusCode: 403,
      error: 'Forbidden',
      message: 'No active relation with this client',
    });
  });

  it('карты режимов: та же ошибка → голый 403', async () => {
    modeMaps.listModeMaps.mockRejectedValue(new NoActiveRelationError());
    const res = await request(app.getHttpServer())
      .get('/api/therapy/mode-maps/5')
      .expect(403);
    expect(res.body).toEqual({ statusCode: 403, message: 'Forbidden' });
  });

  it('конфликты приглашения: 409 с машиночитаемой причиной', () => {
    expect(new TooManyInvitesError().getResponse()).toEqual({
      message: 'Too many live invites',
      reason: 'too_many_invites',
    });
    expect(new AlreadyConnectedError().getResponse()).toEqual({
      message: 'Already connected to another therapist',
      reason: 'already_connected',
    });
  });
});
