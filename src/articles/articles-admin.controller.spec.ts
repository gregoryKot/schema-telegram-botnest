// Каждый метод делегирует в сервис с правильными аргументами (ParseIntPipe
// даёт число, не строку). Защита ключом — admin-key.guard.spec.ts.
import { ArticlesAdminController } from './articles-admin.controller';
import type { ArticlesService } from './articles.service';

function makeArticles() {
  return {
    adminList: jest.fn().mockResolvedValue([{ id: 1, slug: 'a' }]),
    create: jest.fn().mockResolvedValue({ id: 2, slug: 'b' }),
    update: jest.fn().mockResolvedValue({ id: 1, slug: 'a', title: 'upd' }),
    remove: jest.fn().mockResolvedValue({ ok: true }),
  } as unknown as ArticlesService;
}

function makeController() {
  const articles = makeArticles();
  const controller = new ArticlesAdminController(articles);
  return { controller, articles };
}

describe('ArticlesAdminController — действия делегируют в сервис', () => {
  it('list отдаёт adminList сервиса', async () => {
    const { controller, articles } = makeController();
    await expect(controller.list()).resolves.toBeDefined();
    expect(articles.adminList).toHaveBeenCalledTimes(1);
  });

  it('create передаёт DTO целиком', async () => {
    const { controller, articles } = makeController();
    const dto = {
      slug: 'b',
      title: 'B',
      description: 'd',
      content: 'c',
      date: '2026-01-02',
      readMin: 5,
    };
    const res = await controller.create(dto);
    expect(articles.create).toHaveBeenCalledWith(dto);
    expect(res).toEqual({ id: 2, slug: 'b' });
  });

  it('update передаёт id (число, ParseIntPipe в реальном рантайме) и патч', async () => {
    const { controller, articles } = makeController();
    await controller.update(1, { title: 'upd' });
    expect(articles.update).toHaveBeenCalledWith(1, { title: 'upd' });
  });

  it('remove передаёт id и отдаёт результат сервиса', async () => {
    const { controller, articles } = makeController();
    const res = await controller.remove(1);
    expect(articles.remove).toHaveBeenCalledWith(1);
    expect(res).toEqual({ ok: true });
  });
});
