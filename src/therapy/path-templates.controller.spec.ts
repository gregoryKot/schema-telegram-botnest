import { ForbiddenException } from '@nestjs/common';
import { PathTemplatesController } from './path-templates.controller';
import { NoActiveRelationError } from './therapy-errors';

const req = { webUser: { userId: 9n } } as unknown as Parameters<
  PathTemplatesController['list']
>[0];

function setup(role: string) {
  const templates = {
    list: jest.fn().mockResolvedValue([]),
    createFromPath: jest.fn().mockResolvedValue({ id: 1 }),
    rename: jest.fn().mockResolvedValue({ id: 1 }),
    remove: jest.fn().mockResolvedValue(undefined),
  };
  const account = { getUserRole: jest.fn().mockResolvedValue(role) };
  const ctrl = new PathTemplatesController(
    templates as never,
    account as never,
  );
  return { ctrl, templates };
}

describe('PathTemplatesController', () => {
  it('не терапевт — 403 на каждой ручке, сервис не вызван', async () => {
    const { ctrl, templates } = setup('CLIENT');
    const calls = [
      ctrl.list(req),
      ctrl.create(req, { name: 'x', clientId: '7' }),
      ctrl.rename(req, '1', { name: 'x' }),
      ctrl.remove(req, '1'),
    ];
    for (const c of calls) await expect(c).rejects.toThrow(ForbiddenException);
    expect(templates.list).not.toHaveBeenCalled();
    expect(templates.createFromPath).not.toHaveBeenCalled();
  });

  it('терапевт: список, создание (имя без пробелов по краям), переименование, удаление', async () => {
    const { ctrl, templates } = setup('THERAPIST');
    expect(await ctrl.list(req)).toEqual({ templates: [] });
    await ctrl.create(req, { name: '  Мой  ', clientId: '7' });
    expect(templates.createFromPath).toHaveBeenCalledWith(9n, 7n, 'Мой');
    await ctrl.rename(req, '5', { name: 'Новое' });
    expect(templates.rename).toHaveBeenCalledWith(9n, 5, 'Новое');
    await ctrl.remove(req, '5');
    expect(templates.remove).toHaveBeenCalledWith(9n, 5);
  });

  it('нет связи с клиентом — 403', async () => {
    const { ctrl, templates } = setup('THERAPIST');
    templates.createFromPath.mockRejectedValue(new NoActiveRelationError());
    await expect(
      ctrl.create(req, { name: 'x', clientId: '7' }),
    ).rejects.toThrow(ForbiddenException);
  });
});
