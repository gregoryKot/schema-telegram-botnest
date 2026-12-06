import {
  formatGuidePlanOpenLines,
  formatGuideClientContextLines,
  formatGuideConceptAddLines,
  withGuideClientContextLines,
} from './guide-client-context-metrics';

describe('formatGuideClientContextLines', () => {
  it('пустая БД — строки нет', () => {
    expect(
      formatGuideClientContextLines({
        concept: 0,
        guide_clients: 0,
        plan_advice: 0,
        card_term: 0,
      }),
    ).toEqual([]);
  });

  it('один источник — без нуля второго', () => {
    expect(
      formatGuideClientContextLines({
        concept: 3,
        guide_clients: 0,
        plan_advice: 0,
        card_term: 0,
      }),
    ).toEqual([
      'Справочник для клиента, открывали: из вкладки «Концептуализация» — 3',
    ]);
  });

  it('оба источника — одной строкой', () => {
    expect(
      formatGuideClientContextLines({
        concept: 3,
        guide_clients: 2,
        plan_advice: 0,
        card_term: 0,
      }),
    ).toEqual([
      'Справочник для клиента, открывали: из вкладки «Концептуализация» — 3, по имени клиента из справочника — 2',
    ]);
  });
});

describe('formatGuideClientContextLines: план', () => {
  it('открытия из плана — своей частью строки', () => {
    expect(
      formatGuideClientContextLines({
        concept: 0,
        guide_clients: 0,
        plan_advice: 5,
        card_term: 0,
      }),
    ).toEqual([
      'Справочник для клиента, открывали: из вкладки «План работы» — 5',
    ]);
  });
});

describe('formatGuideConceptAddLines', () => {
  it('пустая БД — строки нет', () => {
    expect(formatGuideConceptAddLines(0)).toEqual([]);
  });

  it('добавляли и убирали — одной строкой; только убирали — с заглавной', () => {
    expect(formatGuideConceptAddLines(4, 2)).toEqual([
      'Добавляли клиенту из справочника: 4, убирали: 2',
    ]);
    expect(formatGuideConceptAddLines(0, 1)).toEqual(['Убирали: 1']);
  });

  it('есть добавления — одна строка со счётом', () => {
    expect(formatGuideConceptAddLines(4)).toEqual([
      'Добавляли клиенту из справочника: 4',
    ]);
  });
});

describe('withGuideClientContextLines', () => {
  const prisma = (byFrom: Record<string, number>) =>
    ({
      $queryRaw: () =>
        Promise.resolve(
          ['concept', 'guide_clients', 'plan_advice', 'card_term', 'вне_списка']
            .filter((f) => byFrom[f])
            .map((f) => ({ f, n: byFrom[f] })),
        ),
      analyticsEvent: {
        count: ({ where }: { where: { name: string } }) =>
          Promise.resolve(byFrom[where.name] ?? 0),
      },
    }) as never;

  it('пустая БД — блок без изменений', async () => {
    await expect(withGuideClientContextLines(prisma({}), 'блок')).resolves.toBe(
      'блок',
    );
  });

  it('счёт добавлений дописан отдельной строкой', async () => {
    await expect(
      withGuideClientContextLines(prisma({ guide_concept_add: 2 }), 'блок'),
    ).resolves.toBe('блок\nДобавляли клиенту из справочника: 2');
  });

  it('счёт снятий читается из guide_concept_remove', async () => {
    await expect(
      withGuideClientContextLines(
        prisma({ guide_concept_add: 2, guide_concept_remove: 1 }),
        'блок',
      ),
    ).resolves.toBe('блок\nДобавляли клиенту из справочника: 2, убирали: 1');
  });

  it('переходы из «В плане у» — своей строкой из guide_plan_client_open', async () => {
    await expect(
      withGuideClientContextLines(
        prisma({ guide_plan_client_open: 3 }),
        'блок',
      ),
    ).resolves.toBe('блок\nИз справочника переходили в план клиента: 3');
  });

  it('значение from вне списка игнорируется', async () => {
    await expect(
      withGuideClientContextLines(prisma({ вне_списка: 5 }), 'блок'),
    ).resolves.toBe('блок');
  });

  it('открытия по названию в карточке клиента — своя часть строки (f = card_term)', async () => {
    await expect(
      withGuideClientContextLines(prisma({ card_term: 4 }), 'блок'),
    ).resolves.toBe(
      'блок\nСправочник для клиента, открывали: по названию в карточке клиента — 4',
    );
  });

  it('открытия из плана читаются из строки результата с f = plan_advice', async () => {
    await expect(
      withGuideClientContextLines(prisma({ plan_advice: 3 }), 'блок'),
    ).resolves.toBe(
      'блок\nСправочник для клиента, открывали: из вкладки «План работы» — 3',
    );
  });

  it('счёт по meta.from дописан к блоку', async () => {
    await expect(
      withGuideClientContextLines(prisma({ concept: 1 }), 'блок'),
    ).resolves.toBe(
      'блок\nСправочник для клиента, открывали: из вкладки «Концептуализация» — 1',
    );
  });
});

describe('formatGuidePlanOpenLines', () => {
  it('пустая БД — строки нет', () => {
    expect(formatGuidePlanOpenLines(0)).toEqual([]);
  });
});
