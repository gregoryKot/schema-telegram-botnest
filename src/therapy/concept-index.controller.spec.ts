import { ForbiddenException } from '@nestjs/common';
import type { AuthRequest } from '../api/request-utils';
import { ConceptIndexController } from './concept-index.controller';

const req = { webUser: { userId: 42n } } as AuthRequest;

function make(role: string) {
  const index = jest.fn(async () => [
    { clientId: '7', modeIds: ['m'], schemaIds: ['s'], concernIds: ['c'] },
  ]);
  const titles = jest.fn(async () => [
    { clientId: '7', kind: 'plan', id: 1, title: 'Карающий Критик' },
  ]);
  const ctrl = new ConceptIndexController(
    { index, titles } as never,
    { getUserRole: jest.fn(async () => role) } as never,
  );
  return { ctrl, index };
}

describe('ConceptIndexController', () => {
  it('терапевту отдаёт сводку сервиса по его id', async () => {
    const { ctrl, index } = make('THERAPIST');
    await expect(ctrl.get(req)).resolves.toEqual({
      clients: [
        { clientId: '7', modeIds: ['m'], schemaIds: ['s'], concernIds: ['c'] },
      ],
      titles: [
        { clientId: '7', kind: 'plan', id: 1, title: 'Карающий Критик' },
      ],
    });
    expect(index).toHaveBeenCalledWith(42n);
  });

  it('не-терапевту — 403, сервис не вызывается', async () => {
    const { ctrl, index } = make('CLIENT');
    await expect(ctrl.get(req)).rejects.toThrow(ForbiddenException);
    expect(index).not.toHaveBeenCalled();
  });
});
