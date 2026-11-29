import {
  formatGuideClientContextLines,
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

describe('withGuideClientContextLines', () => {
  const prisma = (byFrom: Record<string, number>) =>
    ({
      analyticsEvent: {
        count: ({ where }: { where: { meta: { equals: string } } }) =>
          Promise.resolve(byFrom[where.meta.equals] ?? 0),
      },
    }) as never;

  it('пустая БД — блок без изменений', async () => {
    await expect(withGuideClientContextLines(prisma({}), 'блок')).resolves.toBe(
      'блок',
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
