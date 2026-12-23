// Образцы для разбора роутов по методу (route-method-auth.ts): оба исхода
// и контрольные. Сценарий находки аудита 2026-10 — гвард на одном методе не
// должен делать защищённым соседний `@Post` с многострочным `@Throttle`.
import {
  duplicateKeys,
  looksAdmin,
  routeMethods,
  unguardedAdminRoutes,
  unclassifiedRoutes,
} from './route-method-auth';

const REL = 'x/x.controller.ts';
const guards = (src: string) =>
  Object.fromEntries(routeMethods(REL, src).map((m) => [m.key, m.guard]));

describe('routeMethods: гвард по методу', () => {
  it('гвард на классе покрывает все методы', () => {
    const src = `
      @Controller('x') @UseGuards(JwtAuthGuard)
      export class C { @Get('a') a() {} @Post('b') b() {} }`;
    expect(guards(src)).toEqual({
      [`${REL}:a`]: 'class',
      [`${REL}:b`]: 'class',
    });
  });

  it('гвард на одном методе не покрывает соседний анонимный @Post с многострочным @Throttle', () => {
    const src = `
      @Controller('x')
      export class C {
        @Get('me')
        @UseGuards(JwtAuthGuard)
        me() {}

        @Post('open')
        @Throttle({
          short: { limit: 3, ttl: 60_000 },
          long: { limit: 10, ttl: 3_600_000 },
        })
        @HttpCode(200)
        open() {}
      }`;
    expect(guards(src)).toEqual({
      [`${REL}:me`]: 'method',
      [`${REL}:open`]: null,
    });
  });

  it('гвард между @Post и многострочным @Throttle засчитывается', () => {
    const src = `
      @Controller('x')
      export class C {
        @Post('a')
        @Throttle({
          short: { limit: 1, ttl: 1 },
        })
        @UseGuards(JwtAuthGuard)
        a() {}
      }`;
    expect(guards(src)).toEqual({ [`${REL}:a`]: 'method' });
  });

  it('OptionalJwtGuard не защита: guard = null, optional — где стоит', () => {
    // Аудит 2026-11: аноним проходит OptionalJwtGuard, а трипваер считал
    // такой роут guarded. Теперь он optional и требует своей записи.
    const src = `
      @Controller('x')
      export class C {
        @Get('a') @UseGuards(OptionalJwtGuard) a() {}
        @Get('b') @UseGuards(JwtAuthGuard) b() {}
      }
      @Controller('y') @UseGuards(OptionalJwtGuard)
      export class D { @Get('c') c() {} }`;
    const by = Object.fromEntries(
      routeMethods(REL, src).map((m) => [m.key, [m.guard, m.optional]]),
    );
    expect(by).toEqual({
      [`${REL}:a`]: [null, 'method'],
      [`${REL}:b`]: ['method', null],
      [`${REL}:c`]: [null, 'class'],
    });
  });

  it('чужой гвард не засчитывается', () => {
    const src = `
      @Controller('x') @UseGuards(SomeOtherGuard)
      export class C { @Get('a') a() {} }`;
    expect(guards(src)).toEqual({ [`${REL}:a`]: null });
  });

  it('метод без роут-декоратора и класс без @Controller игнорируются', () => {
    const src = `
      @Controller('x')
      export class C { @UseGuards(JwtAuthGuard) helper() {} @Get('a') a() {} }
      export class NotController { @Get('b') b() {} }`;
    expect(Object.keys(guards(src))).toEqual([`${REL}:a`]);
  });
});

describe('unclassifiedRoutes: у каждого не-guarded роута своя запись', () => {
  const src = `
    @Controller('x')
    export class C {
      @Get('open') open() {}
      @Get('opt') @UseGuards(OptionalJwtGuard) opt() {}
      @Get('safe') @UseGuards(JwtAuthGuard) safe() {}
    }`;
  const methods = () => routeMethods(REL, src);
  const reason = 'причина длиной больше двадцати символов';

  it('optional-роут без записи — красный, даже если он есть в ANONYMOUS', () => {
    expect(
      unclassifiedRoutes(
        methods(),
        { [`${REL}:opt`]: reason, [`${REL}:open`]: reason },
        {},
      ),
    ).toEqual([`${REL}:opt`]);
  });

  it('анонимный роут в реестре optional не прячется', () => {
    expect(
      unclassifiedRoutes(
        methods(),
        {},
        { [`${REL}:open`]: reason, [`${REL}:opt`]: reason },
      ),
    ).toEqual([`${REL}:open`]);
  });

  it('каждый в своём реестре — зелёный; guarded записи не требует', () => {
    expect(
      unclassifiedRoutes(
        methods(),
        { [`${REL}:open`]: reason },
        { [`${REL}:opt`]: reason },
      ),
    ).toEqual([]);
  });
});

describe('duplicateKeys: коллизия ключа без имени класса', () => {
  it('одноимённые методы двух @Controller в одном файле дают общий ключ', () => {
    const src = `
      @Controller('a') export class A { @Get('x') open() {} }
      @Controller('b') export class B { @Post('y') open() {} }`;
    expect(duplicateKeys(routeMethods(REL, src))).toEqual([`${REL}:open`]);
  });

  it('контроль: разные имена методов — коллизии нет', () => {
    const src = `
      @Controller('a') export class A { @Get('x') one() {} }
      @Controller('b') export class B { @Post('y') two() {} }`;
    expect(duplicateKeys(routeMethods(REL, src))).toEqual([]);
  });
});

describe('админ-ручки: AdminKeyGuard', () => {
  const unguarded = (src: string) =>
    unguardedAdminRoutes(routeMethods(REL, src));

  it('гвард на классе или методе — чисто', () => {
    const src = `
      @Controller('api/x/admin') @UseGuards(AdminKeyGuard)
      export class C { @Get('a') a() {} }
      @Controller('api/y/admin')
      export class D { @Get('b') @UseGuards(AdminKeyGuard) b() {} }`;
    expect(unguarded(src)).toEqual([]);
  });

  it('новая ручка без гварда и под чужим гвардом — красное', () => {
    const src = `
      @Controller('api/x/admin')
      export class C {
        @Get('a') @UseGuards(AdminKeyGuard) a() {}
        @Post('b') b() {}
        @Post('c') @UseGuards(JwtAuthGuard) c() {}
      }`;
    expect(unguarded(src)).toEqual([`${REL}:b`, `${REL}:c`]);
  });

  it('looksAdmin: по пути и имени файла, обычный контроллер — нет', () => {
    expect(looksAdmin(REL, `@Controller('api/x/admin') class C {}`)).toBe(true);
    expect(looksAdmin('x/x-admin.controller.ts', '')).toBe(true);
    expect(looksAdmin(REL, `@Controller('api/x') class C {}`)).toBe(false);
  });
});
