// assertClientCard (Т9 аудита 2026-11-29): чужая и несуществующая карточка — один 404;
// офлайн-карточка (clientId < 0) проходит только у своего терапевта.
import { NotFoundException } from '@nestjs/common';
import { TherapyRelationsService } from './therapy-relations.service';

const T = 1n;
const C = 2n;

function make(found: unknown) {
  const findFirst = jest.fn().mockResolvedValue(found);
  const prisma = { therapyRelation: { findFirst } };
  const service = new TherapyRelationsService(prisma as never, {} as never);
  return { service, findFirst };
}

describe('TherapyRelationsService.assertClientCard', () => {
  it('своя активная связь с клиентом — проходит, ищет по терапевту, клиенту и active', async () => {
    const { service, findFirst } = make({ id: 7 });
    await expect(service.assertClientCard(T, C)).resolves.toBeUndefined();
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          therapistId: T,
          clientId: C,
          status: 'active',
        }),
      }),
    );
  });

  it('чужой или несуществующий клиент — 404', async () => {
    await expect(
      make(null).service.assertClientCard(T, C),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('офлайн-карточка (-id связи) ищется по id связи и терапевту, без аккаунта клиента', async () => {
    const { service, findFirst } = make({ id: 5 });
    await expect(service.assertClientCard(T, -5n)).resolves.toBeUndefined();
    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 5, therapistId: T, clientId: null },
      }),
    );
  });
});
