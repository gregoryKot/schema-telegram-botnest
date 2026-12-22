// Код карточки вместо Telegram ID в therapy-API (аудит 2026-11-29, Т8):
// гард меняет код на «id клиента» до хендлера и ValidationPipe. Шов — настоящий
// Nest с гардом, @Param и DTO с ClientIdField: подмена обязана дойти до них.
import {
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  Param,
  Post,
  UseGuards,
  ValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { PrismaService } from '../prisma/prisma.service';
import { ClientRefGuard, FormerClientRefGuard } from './client-ref.guard';
import { ClientIdField } from './dto/client-id.decorator';

const T = 7n;
type Row = {
  id: number;
  clientId: bigint | null;
  urlCode: string;
  therapistId: bigint;
  status: string;
};
const ROWS: Row[] = [
  {
    id: 1,
    clientId: 555n,
    urlCode: 'abcdefgh',
    therapistId: T,
    status: 'active',
  },
  {
    id: 2,
    clientId: null,
    urlCode: 'hjkmnpqr',
    therapistId: T,
    status: 'active',
  },
  {
    id: 3,
    clientId: 556n,
    urlCode: 'ssssssss',
    therapistId: T,
    status: 'ended',
  },
  {
    id: 4,
    clientId: 557n,
    urlCode: 'gggggggg',
    therapistId: 8n,
    status: 'active',
  },
];

function fakePrisma() {
  const findMany = jest.fn(
    ({
      where,
    }: {
      where: { urlCode: { in: string[] }; therapistId: bigint; status: string };
    }) =>
      Promise.resolve(
        ROWS.filter(
          (r) =>
            where.urlCode.in.includes(r.urlCode) &&
            r.therapistId === where.therapistId &&
            r.status === where.status,
        ),
      ),
  );
  return {
    findMany,
    prisma: { therapyRelation: { findMany } } as unknown as PrismaService,
  };
}

function ctx(req: object): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
}

const reqOf = (extra: object) => ({
  webUser: { userId: T },
  params: {},
  body: {},
  ...extra,
});

describe('ClientRefGuard', () => {
  it('код карточки в :clientId → id клиента; офлайн-карточка → -id связи', async () => {
    const { prisma } = fakePrisma();
    const a = reqOf({ params: { clientId: 'abcdefgh' } });
    const b = reqOf({ params: { clientId: 'hjkmnpqr' } });
    await new ClientRefGuard(prisma).canActivate(ctx(a));
    await new ClientRefGuard(prisma).canActivate(ctx(b));
    expect(a.params).toEqual({ clientId: '555' });
    expect(b.params).toEqual({ clientId: '-2' });
  });

  it('числовой id и мусор: в пути — 404, в теле — 400, в базу не ходят', async () => {
    const { prisma, findMany } = fakePrisma();
    const guard = new ClientRefGuard(prisma);
    const bad = (req: object) => guard.canActivate(ctx(req));
    for (const clientId of ['555', '-2', 'zzz'])
      await expect(bad(reqOf({ params: { clientId } }))).rejects.toMatchObject({
        status: 404,
      });
    await expect(
      bad(reqOf({ body: { clientId: '555' } })),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      bad(reqOf({ body: { clientIds: ['abcdefgh', '-9'] } })),
    ).rejects.toMatchObject({ status: 400 });
    expect(findMany).not.toHaveBeenCalled();
  });

  it('ручка без клиента в запросе проходит без базы', async () => {
    const { prisma, findMany } = fakePrisma();
    const req = reqOf({ body: { text: 'x' } });
    expect(await new ClientRefGuard(prisma).canActivate(ctx(req))).toBe(true);
    expect(findMany).not.toHaveBeenCalled();
  });

  it('код чужого терапевта, бывшей связи и выдуманный — 404', async () => {
    const { prisma } = fakePrisma();
    for (const code of ['gggggggg', 'ssssssss', 'aaaaaaaa']) {
      const req = reqOf({ params: { clientId: code } });
      await expect(
        new ClientRefGuard(prisma).canActivate(ctx(req)),
      ).rejects.toMatchObject({
        status: 404,
      });
    }
  });

  it('тело: clientId и clientIds — одним запросом', async () => {
    const { prisma, findMany } = fakePrisma();
    const req = reqOf({
      params: { clientId: 'abcdefgh' },
      body: { clientId: 'hjkmnpqr', clientIds: ['abcdefgh', 'hjkmnpqr'] },
    });
    await new ClientRefGuard(prisma).canActivate(ctx(req));
    expect(req.body).toEqual({
      clientId: '-2',
      clientIds: ['555', '-2'],
    });
    expect(findMany).toHaveBeenCalledTimes(1);
  });

  it('список длиннее потолка DTO не резолвится: его отобьёт валидация', async () => {
    const { prisma, findMany } = fakePrisma();
    const clientIds = Array.from({ length: 51 }, () => 'abcdefgh');
    const req = reqOf({ body: { clientIds } });
    await new ClientRefGuard(prisma).canActivate(ctx(req));
    expect(req.body).toEqual({ clientIds });
    expect(findMany).not.toHaveBeenCalled();
  });

  it('FormerClientRefGuard ищет среди завершённых связей', async () => {
    const { prisma } = fakePrisma();
    const ended = reqOf({ params: { clientId: 'ssssssss' } });
    await new FormerClientRefGuard(prisma).canActivate(ctx(ended));
    expect(ended.params).toEqual({ clientId: '556' });
    const active = reqOf({ params: { clientId: 'abcdefgh' } });
    await expect(
      new FormerClientRefGuard(prisma).canActivate(ctx(active)),
    ).rejects.toMatchObject({
      status: 404,
    });
  });
});

class AuthStub implements CanActivate {
  canActivate(c: ExecutionContext) {
    c.switchToHttp().getRequest<{ webUser: object }>().webUser = { userId: T };
    return true;
  }
}

class BodyDto {
  @ClientIdField()
  clientId!: string;
}

@Controller('probe')
@UseGuards(AuthStub, ClientRefGuard)
class ProbeController {
  @Post(':clientId')
  echo(@Param('clientId') clientId: string, @Body() body: BodyDto) {
    return { clientId, body: body.clientId };
  }
}

describe('ClientRefGuard на шве Nest: @Param и ValidationPipe видят подмену', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ProbeController],
      providers: [{ provide: PrismaService, useValue: fakePrisma().prisma }],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();
  });

  afterAll(() => app.close());

  it('код в пути и в теле доходит до хендлера числом и проходит DTO', async () => {
    const res = await request(app.getHttpServer())
      .post('/probe/abcdefgh')
      .send({ clientId: 'hjkmnpqr' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ clientId: '555', body: '-2' });
  });

  it('числовой id в пути — 404, в теле — 400; чужой код — 404', async () => {
    const server = app.getHttpServer();
    const num = await request(server)
      .post('/probe/555')
      .send({ clientId: 'hjkmnpqr' });
    expect(num.status).toBe(404);
    const body = await request(server)
      .post('/probe/abcdefgh')
      .send({ clientId: '-2' });
    expect(body.status).toBe(400);
    const foreign = await request(server)
      .post('/probe/gggggggg')
      .send({ clientId: 'hjkmnpqr' });
    expect(foreign.status).toBe(404);
  });
});
