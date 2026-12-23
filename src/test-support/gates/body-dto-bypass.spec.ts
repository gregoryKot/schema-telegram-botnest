// check-body-dto.mjs: класс без валидаторов — не DTO; тело мимо @Body() (req.body)
// и обходы переносом строки / переименованием. Оба исхода (правило №15).
import { runGate } from './gate-sandbox';
import { importExport } from './pattern-loader';

const HEAD = [
  "import { Body, Controller, Post, Req, RawBody } from '@nestjs/common';",
  "import { IsInt, ValidateNested } from 'class-validator';",
  "import { Type } from 'class-transformer';",
  "import { PickType } from '@nestjs/mapped-types';",
  'class Ok { @IsInt() a!: number; }',
].join('\n');

const gate = (params: string, extra = '', body = '') =>
  runGate('check-body-dto.mjs', {
    'scripts/body-dto-baseline.json': '{}',
    'src/foo.controller.ts': [
      HEAD,
      extra,
      "@Controller('foo')",
      'export class FooController {',
      '  @Post()',
      `  handle(${params}) {${body}}`,
      '}',
      '',
    ].join('\n'),
  });

describe('check-body-dto.mjs — что считается DTO', () => {
  it.each([
    ['класс без декораторов', 'class D { a: number; }'],
    ['пустой класс', 'class D {}'],
    ['одно поле без валидатора', 'class D { @IsInt() a: number; b: string; }'],
    ['только @Type', 'class D { @Type(() => Number) a: number; }'],
    ['декоратор в комментарии', 'class D { /* @IsInt() */ a: number; }'],
    ['не тот IsInt', 'class D { @IsNice() a: number; }'],
    ['база без валидаторов', 'class B { x: string; }\nclass D extends B {}'],
    [
      'свой PickType',
      'class B { x: string; }\nclass D extends PickType(B, ["x"]) {}',
    ],
    ['неизвестная фабрика', 'class D extends mixin(Ok) {}'],
    ['ValidateNested без @Type', 'class D { @ValidateNested() a: Ok; }'],
    [
      'вложенный без валидаторов',
      'class N { x: string; }\nclass D { @ValidateNested() @Type(() => N) a: N; }',
    ],
  ])('%s — exit 1', (_name, code) => {
    const res = gate('@Body() dto: D', code);
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('@Body() ...: D');
  });

  it.each([
    ['наследник валидируемого', 'class D extends Ok {}'],
    ['mapped type', 'class D extends PickType(Ok, ["a"] as const) {}'],
    ['вложенный DTO', 'class D { @ValidateNested() @Type(() => Ok) a: Ok; }'],
    [
      'составной декоратор',
      'const F = () => applyDecorators(IsInt());\nclass D { @F() a: number; }',
    ],
    [
      'ручная фабрика',
      'const F = () => (t, k) => { IsInt()(t, k); };\nclass D { @F() a: number; }',
    ],
  ])('%s — exit 0', (_name, code) => {
    expect(gate('@Body() dto: D', code).status).toBe(0);
  });

  it('`import type` DTO стирает метакласс — exit 1', () => {
    const res = runGate('check-body-dto.mjs', {
      'scripts/body-dto-baseline.json': '{}',
      'src/d.ts':
        "import { IsInt } from 'class-validator';\nexport class D { @IsInt() a: number; }\n",
      'src/foo.controller.ts':
        "import { Body } from '@nestjs/common';\nimport type { D } from './d';\nclass C { h(@Body() dto: D) {} }\n",
    });
    expect(res.status).toBe(1);
  });
});

describe('check-body-dto.mjs — обходы', () => {
  it.each([
    ['перенос строки', '@Body(\n)\n    dto\n    :\n    Record<string, string>'],
    ['pipe без поля', '@Body(new ValidationPipe()) dto: any'],
    ['деструктуризация @Body', '@Body() { a }: any'],
    ['массив DTO', '@Body() dto: Ok[]'],
    ['union', '@Body() dto: Ok | null'],
    ['@RawBody', '@RawBody() raw: Buffer'],
    ['деструктуризация @Req', '@Req() { body }: any'],
  ])('%s — exit 1', (_name, params) => {
    expect(gate(params).status).toBe(1);
  });

  it.each([
    'use(req.body);',
    'use(req\n      .body);',
    'use(req?.body.a);',
    "use(req['body']);",
    'use((req as any).body);',
    'use((req as unknown as { body: X }).body);',
    'const { body } = req;',
    'const { user, body: data } = req;',
    'use(req.rawBody);',
  ])('@Req() и %j — exit 1', (body) => {
    const res = gate('@Req() req: any', '', body);
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('.body мимо ValidationPipe');
  });

  it('@Req() без чтения тела — exit 0 (контроль)', () => {
    const body = 'use(req.user, dto.body, other.req.body); const { ip } = req;';
    expect(gate('@Req() req: any, @Body() dto: Ok', '', body).status).toBe(0);
  });

  it('переименованные Body/Req и файл не *.controller.ts — exit 1', () => {
    const res = runGate('check-body-dto.mjs', {
      'scripts/body-dto-baseline.json': '{}',
      'src/hidden.ts':
        "import { Body as B, Req as R } from '@nestjs/common';\nclass C { h(@B() a: any, @R() r: any) { use(r.body); } }\n",
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('src/hidden.ts');
    expect(res.stderr).toContain('.body мимо ValidationPipe');
  });
});

describe('модули гейта напрямую', () => {
  it('body-dto-classes.mjs: parseImports помнит алиас и `type`', () => {
    const out = importExport(
      'body-dto-classes.mjs',
      'parseImports',
      `(fn) => [...fn("import type { A as B } from './a';")]`,
    );
    expect(JSON.parse(out)).toEqual([
      ['B', { from: './a', name: 'A', typeOnly: true }],
    ]);
  });

  it('body-dto-rules.mjs: bodyUses отдаёт находку с вердиктом', () => {
    const out = importExport(
      'body-dto-rules.mjs',
      'bodyUses',
      `(fn) => fn('h(@Body() dto: D) {}', new Map(), () => true)`,
    );
    expect(JSON.parse(out)).toMatchObject([{ label: 'D', ok: true }]);
  });
});
