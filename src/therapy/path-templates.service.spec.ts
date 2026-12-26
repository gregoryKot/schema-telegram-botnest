import { BadRequestException, NotFoundException } from '@nestjs/common';
import {
  createFakeTable,
  createFakeTransaction,
} from '../test-support/fake-prisma.spec-helper';
import { TherapyPathService } from './therapy-path.service';
import { TherapyPlanService } from './therapy-plan.service';
import { PathTemplatesService } from './path-templates.service';
import { OWN_TEMPLATES_MAX } from './path-template.types';
import { NoActiveRelationError } from './therapy-errors';

const T = 9n;
const OTHER_T = 10n;
const C1 = 7n;
const C2 = 8n;

const stamps = () => ({ createdAt: new Date(), updatedAt: new Date() });
const phaseDefaults = () => ({
  ...{ goal: null, note: null, startedAt: null, endedAt: null },
  criteriaDone: [],
  ...stamps(),
});
const itemDefaults = () => ({
  ...{ status: 'planned', taskId: null, phaseId: null },
  ...stamps(),
});

function setup() {
  const table = (defaults: () => object) => createFakeTable([], { defaults });
  const prisma: Record<string, unknown> = {
    therapyPath: table(stamps),
    therapyPathPhase: table(phaseDefaults),
    therapistNote: { findMany: async () => [], update: async () => ({}) },
    therapyPlanItem: table(itemDefaults),
    therapistPathTemplate: table(stamps),
  };
  prisma.$transaction = createFakeTransaction(prisma);
  // T ведёт C1 и C2, OTHER_T — только C1.
  const led: Record<string, bigint[]> = { '9': [C1, C2], '10': [C1] };
  const relations = {
    assertHasClient: async (t: bigint, c: bigint) => {
      if (!led[String(t)]?.includes(c)) throw new NoActiveRelationError();
    },
  };
  const db = prisma as never;
  return {
    prisma,
    paths: new TherapyPathService(db, relations as never),
    plan: new TherapyPlanService(db, relations as never),
    templates: new PathTemplatesService(db, relations as never),
  };
}

type S = ReturnType<typeof setup>;

// Путь клиента C1 с заметкой, целью, статусом и датой, чтобы проверить, что в шаблон они не едут.
async function richPath({ paths, plan }: S) {
  const path = await paths.create(T, C1, {
    startDate: '2026-11-02',
    templateId: 'general',
    phases: [
      { name: 'Оценка', goal: 'секретная цель', weeks: 4 },
      { name: 'Связь', weeks: null },
    ],
  });
  const [p0] = path.phases;
  await paths.updatePhase(T, p0.id, {
    note: 'секретная заметка',
    startedAt: '2026-11-03',
  });
  const [item] = await plan.create(T, [C1], {
    rubric: 'cognitive',
    text: 'Дневник схем',
    sourceAddress: 'mode:critic/cognitive',
    phaseId: p0.id,
  });
  await plan.update(T, item.id, { status: 'done' });
  await plan.create(T, [C1], { rubric: 'safety', text: 'Без фазы' });
  return path;
}

describe('PathTemplatesService', () => {
  it('сохранил → нашёл: структура без данных клиента, ', async () => {
    const s = setup();
    await richPath(s);
    const made = await s.templates.createFromPath(T, C1, 'Мой шаблон');
    expect(made.body).toEqual({
      v: 1,
      phases: [
        {
          name: 'Оценка',
          weeks: 4,
          items: [
            {
              rubric: 'cognitive',
              text: 'Дневник схем',
              sourceAddress: 'mode:critic/cognitive',
            },
          ],
        },
        { name: 'Связь', weeks: null, items: [] },
      ],
    });
    const json = JSON.stringify(made);
    for (const leak of ['секретная', '2026-11', 'done', 'Без фазы', '"7"'])
      expect(json).not.toContain(leak);
    expect(await s.templates.list(T)).toEqual([made]);
  });

  it('пути нет — 404; чужой клиент — ошибка связи', async () => {
    const s = setup();
    await expect(s.templates.createFromPath(T, C1, 'x')).rejects.toThrow(
      NotFoundException,
    );
    await expect(s.templates.createFromPath(OTHER_T, C2, 'x')).rejects.toThrow(
      'No active relation',
    );
  });

  it('лимит шаблонов — 400', async () => {
    const s = setup();
    await richPath(s);
    for (let i = 0; i < OWN_TEMPLATES_MAX; i++)
      await s.templates.createFromPath(T, C1, `Ш${i}`);
    await expect(s.templates.createFromPath(T, C1, 'лишний')).rejects.toThrow(
      BadRequestException,
    );
  });

  it('переименование и удаление: чужой и повторный — 404', async () => {
    const s = setup();
    await richPath(s);
    const { id } = await s.templates.createFromPath(T, C1, 'Старое');
    await expect(s.templates.rename(OTHER_T, id, 'Взлом')).rejects.toThrow(
      NotFoundException,
    );
    await expect(s.templates.remove(OTHER_T, id)).rejects.toThrow(
      NotFoundException,
    );
    expect((await s.templates.rename(T, id, 'Новое')).name).toBe('Новое');
    expect((await s.templates.list(OTHER_T)).length).toBe(0);
    await s.templates.remove(T, id);
    await expect(s.templates.remove(T, id)).rejects.toThrow(NotFoundException);
    expect(await s.templates.list(T)).toEqual([]);
  });

  it('путь из своего шаблона: фазы и пункты, templateId пуст, позиции продолжаются', async () => {
    const s = setup();
    await richPath(s);
    const tpl = await s.templates.createFromPath(T, C1, 'Мой');
    await s.plan.create(T, [C2], { rubric: 'safety', text: 'старый пункт' });

    const path = await s.paths.create(T, C2, {
      startDate: '2026-12-01',
      templateId: 'general',
      ownTemplateId: tpl.id,
      phases: [],
    });
    expect(path.templateId).toBeNull();
    expect(path.phases.map((p) => [p.name, p.weeks, p.goal])).toEqual([
      ['Оценка', 4, null],
      ['Связь', null, null],
    ]);
    expect(path.phases[0].templatePhaseId).toBeNull();
    const items = await s.plan.list(T, C2);
    const added = items.find((i) => i.text === 'Дневник схем');
    expect(added).toMatchObject({
      phaseId: path.phases[0].id,
      status: 'planned',
      sourceAddress: 'mode:critic/cognitive',
      position: 1,
    });
  });

  it('чужой шаблон — 404 и путь не создаётся', async () => {
    const s = setup();
    await richPath(s);
    const tpl = await s.templates.createFromPath(T, C1, 'Мой');
    await expect(
      s.paths.create(OTHER_T, C1, {
        startDate: '2026-12-01',
        ownTemplateId: tpl.id,
        phases: [],
      }),
    ).rejects.toThrow(NotFoundException);
    expect(await s.paths.get(OTHER_T, C1)).toBeNull();
  });
});
