// site-content.service.ts — редактируемое из админки фото хиро-блока.
// Хранится в общей key-value таблице bookingSetting.
import { SiteContentService } from './site-content.service';

function makeDb(seedSettings: Record<string, string> = {}) {
  const settings: Record<string, string> = { ...seedSettings };
  const db = {
    bookingSetting: {
      findUnique: jest.fn(({ where }: any) => {
        const value = settings[where.key];
        return value === undefined ? null : { key: where.key, value };
      }),
      upsert: jest.fn(({ where, create, update }: any) => {
        settings[where.key] =
          settings[where.key] !== undefined ? update.value : create.value;
        return { key: where.key, value: settings[where.key] };
      }),
    },
    _settings: settings,
  };
  return db;
}

describe('SiteContentService.getPublicContent', () => {
  it('пустая БД (чистый инстанс) → heroPhoto null, других полей нет', async () => {
    const svc = new SiteContentService(makeDb() as any);
    await expect(svc.getPublicContent()).resolves.toEqual({ heroPhoto: null });
  });

  it('сохранённое фото отдаётся как есть; старые ключи бегущей строки не читаются', async () => {
    const db = makeDb({
      heroPhoto: 'data:image/png;base64,xyz',
      marqueeTopicsA: '[]',
    });
    const svc = new SiteContentService(db as any);
    await expect(svc.getPublicContent()).resolves.toEqual({
      heroPhoto: 'data:image/png;base64,xyz',
    });
  });

  it('сохранённая пустая строка возвращается как есть (не как null) — get() отличает "нет записи" от "записана пустая строка"', async () => {
    // `get()` подставляет
    // null только когда строки в bookingSetting вовсе нет (row отсутствует).
    // Если строка есть и равна '', она возвращается как ''.
    const db = makeDb({ heroPhoto: '' });
    const svc = new SiteContentService(db as any);

    const content = await svc.getPublicContent();
    expect(content.heroPhoto).toBe('');
  });
});

describe('SiteContentService — сохранение (set) и read-after-write', () => {
  it('setHeroPhoto → следующий getPublicContent видит новое значение', async () => {
    const db = makeDb();
    const svc = new SiteContentService(db as any);

    await svc.setHeroPhoto('data:image/png;base64,new-photo');
    const content = await svc.getPublicContent();

    expect(content.heroPhoto).toBe('data:image/png;base64,new-photo');
  });

  it('setHeroPhoto дважды — обновляет значение (upsert.update), не создаёт вторую запись', async () => {
    const db = makeDb();
    const svc = new SiteContentService(db as any);

    await svc.setHeroPhoto('first');
    await svc.setHeroPhoto('second');

    expect(db._settings['heroPhoto']).toBe('second');
    expect(db.bookingSetting.upsert).toHaveBeenCalledTimes(2);
  });
});
