import {
  formatGuideClientContextLines,
  formatGuideConceptAddLines,
  withGuideClientContextLines,
} from './guide-client-context-metrics';

describe('formatGuideClientContextLines', () => {
  it('пустая БД — строки нет', () => {
    expect(
      formatGuideClientContextLines({ concept: 0, guide_clients: 0 }),
    ).toEqual([]);
  });

  it('один источник — без нуля второго', () => {
    expect(
      formatGuideClientContextLines({ concept: 3, guide_clients: 0 }),
    ).toEqual([
      'Справочник для клиента, открывали: из вкладки «Концептуализация» — 3',
    ]);
  });

  it('оба источника — одной строкой', () => {
    expect(
      formatGuideClientContextLines({ concept: 3, guide_clients: 2 }),
    ).toEqual([
      'Справочник для клиента, открывали: из вкладки «Концептуализация» — 3, по имени клиента из справочника — 2',
    ]);
  });
});

describe('formatGuideConceptAddLines', () => {
  it('пустая БД — строки нет', () => {
    expect(formatGuideConceptAddLines(0)).toEqual([]);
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
          ['concept', 'guide_clients', 'вне_списка']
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

  it('значение from вне списка игнорируется', async () => {
    await expect(
      withGuideClientContextLines(prisma({ вне_списка: 5 }), 'блок'),
    ).resolves.toBe('блок');
  });

  it('счёт по meta.from дописан к блоку', async () => {
    await expect(
      withGuideClientContextLines(prisma({ concept: 1 }), 'блок'),
    ).resolves.toBe(
      'блок\nСправочник для клиента, открывали: из вкладки «Концептуализация» — 1',
    );
  });
});
