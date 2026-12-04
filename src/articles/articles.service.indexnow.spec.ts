// Правка статьи в админке → адрес статьи и списка уходят в IndexNow (шов
// ArticlesService → IndexNowService.notify). Сама отправка — indexnow.service.spec.ts.
import { ArticlesService } from './articles.service';

function setup() {
  const rows = [{ id: 1, slug: 'old-slug' }];
  const prisma = {
    article: {
      findUnique: jest.fn(
        ({ where }: any) => rows.find((r) => r.id === where.id) ?? null,
      ),
      create: jest.fn(({ data }: any) => ({ id: 2, ...data })),
      update: jest.fn(({ data }: any) => ({
        id: 1,
        slug: data.slug ?? 'old-slug',
      })),
      delete: jest.fn(() => ({})),
    },
  };
  const indexNow = { notify: jest.fn() };
  const svc = new ArticlesService(prisma as any, indexNow as any);
  return { svc, indexNow };
}

const S = 'https://schemehappens.ru';

describe('ArticlesService → IndexNow', () => {
  it('создание статьи пингует её адрес и список', async () => {
    const { svc, indexNow } = setup();
    await svc.create({ slug: 'new', date: '2026-12-01' } as any);
    expect(indexNow.notify).toHaveBeenCalledWith([
      `${S}/articles/new`,
      `${S}/articles`,
    ]);
  });

  it('смена slug при правке пингует и старый, и новый адрес', async () => {
    const { svc, indexNow } = setup();
    await svc.update(1, { slug: 'renamed' });
    expect(indexNow.notify).toHaveBeenCalledWith([
      `${S}/articles/old-slug`,
      `${S}/articles/renamed`,
      `${S}/articles`,
    ]);
  });

  it('удаление пингует удалённый адрес', async () => {
    const { svc, indexNow } = setup();
    await svc.remove(1);
    expect(indexNow.notify).toHaveBeenCalledWith([
      `${S}/articles/old-slug`,
      `${S}/articles`,
    ]);
  });

  it('несуществующая статья — пинга нет', async () => {
    const { svc, indexNow } = setup();
    await expect(svc.update(99, { title: 'x' })).rejects.toThrow();
    expect(indexNow.notify).not.toHaveBeenCalled();
  });
});
