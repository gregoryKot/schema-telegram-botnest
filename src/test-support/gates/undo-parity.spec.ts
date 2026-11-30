// Тест гейта check-undo-parity.mjs — «что можно добавить, то можно убрать».
// Оба исхода (правило №15): чистое дерево зелёное, каждая форма регресса —
// красная; контрольный образец: hole без строки в BACKLOG краснеет.
import { readFileSync } from 'fs';
import { join } from 'path';
import { runGate } from './gate-sandbox';

const ROOT = join(__dirname, '..', '..', '..');
const REASON = 'настройка: следующая запись затирает прежнюю целиком';

const controller = (body: string, prefix = 'api/x') =>
  [
    `@Controller('${prefix}')`,
    'export class XController {',
    body,
    '}',
    '',
  ].join('\n');

const gate = (
  files: Record<string, string>,
  baseline: object = {},
  backlog = '',
) =>
  runGate(
    'check-undo-parity.mjs',
    {
      ...files,
      'scripts/undo-parity-baseline.json': JSON.stringify(baseline),
      'docs/BACKLOG.md': backlog,
    },
    { git: true },
  );

const PAIRED = controller(
  [
    "  @Post('items') add() {}",
    "  @Delete('items/:id') del() {}",
    "  @Patch('items/:id') edit() {}",
  ].join('\n'),
);

describe('check-undo-parity.mjs', () => {
  it('пара по тому же пути и записи с решением — exit 0', () => {
    const res = gate(
      {
        'src/a.controller.ts': PAIRED,
        'src/b.controller.ts': controller(
          [
            "  @Post('settings') s() {}",
            "  @Post('sub') sub() {}",
            "  @Post('sub/cancel/:id') c() {}",
          ].join('\n'),
          'api/y',
        ),
        'webapp/src/ev.ts':
          'export function announceThingAdded() {}\nexport function announceThingRemoved() {}\n',
      },
      {
        'POST /api/y/settings': { status: 'overwrite', reason: REASON },
        'POST /api/y/sub': { undo: 'POST /api/y/sub/cancel/:param' },
        'POST /api/y/sub/cancel/:param': {
          status: 'action',
          reason: 'отмена подписки, сама ничего не добавляет',
        },
      },
    );
    expect(res.stdout).toContain('✓ гейт «добавил — можно убрать»');
    expect(res.status).toBe(0);
  });

  it('пишущая ручка без пары и без записи — красное, с именем маршрута', () => {
    const res = gate({
      'src/a.controller.ts': controller("  @Post('notes') add() {}"),
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('POST /api/x/notes');
  });

  it('undo на несуществующую ручку — красное', () => {
    const res = gate(
      { 'src/a.controller.ts': controller("  @Post('notes') add() {}") },
      {
        'POST /api/x/notes': { undo: 'DELETE /api/x/nope/:param' },
      },
    );
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('такой ручки нет');
  });

  it('hole с ключом в BACKLOG — зелёное; без строки в BACKLOG (контроль) — красное', () => {
    const files = {
      'src/a.controller.ts': controller("  @Post('notes') add() {}"),
    };
    const baseline = {
      'POST /api/x/notes': {
        status: 'hole',
        reason: 'заметку нельзя удалить ни на одном экране',
      },
    };
    expect(
      gate(files, baseline, '- `POST /api/x/notes` — нет удаления\n').status,
    ).toBe(0);
    const red = gate(files, baseline, '');
    expect(red.status).toBe(1);
    expect(red.stderr).toContain('не записана в docs/BACKLOG.md');
  });

  it('причина-отписка и короткая причина — красное', () => {
    const files = {
      'src/a.controller.ts': controller("  @Post('notes') add() {}"),
    };
    expect(
      gate(files, {
        'POST /api/x/notes': { status: 'action', reason: 'коротко' },
      }).status,
    ).toBe(1);
    const lazy = gate(files, {
      'POST /api/x/notes': {
        status: 'action',
        reason: 'разберёмся потом, пока так сойдёт',
      },
    });
    expect(lazy.status).toBe(1);
    expect(lazy.stderr).toContain('отписку');
  });

  it('протухшая запись (пара уже есть) — красное', () => {
    const res = gate(
      { 'src/a.controller.ts': PAIRED },
      {
        'POST /api/x/items': {
          status: 'hole',
          reason: 'заметку нельзя удалить ни на одном экране',
        },
      },
    );
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('протухшие записи');
  });

  it('событие announce<X>Appended без announce<X>Removed — красное; тестовые файлы не считаются', () => {
    const res = gate({
      'webapp/src/ev.ts': 'export function announceNoteAppended() {}\n',
      'webapp/src/ev.test.ts': 'export function announceNoteRemoved() {}\n',
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('event:announceNoteAppended');
  });

  it('реальный бейслайн: у каждой записи undo или статус с причиной', () => {
    const real = JSON.parse(
      readFileSync(join(ROOT, 'scripts', 'undo-parity-baseline.json'), 'utf8'),
    ) as Record<string, { undo?: string; status?: string; reason?: string }>;
    for (const entry of Object.values(real)) {
      expect(entry.undo ?? entry.status).toBeTruthy();
      if (!entry.undo)
        expect((entry.reason ?? '').length).toBeGreaterThanOrEqual(20);
    }
  });
});
