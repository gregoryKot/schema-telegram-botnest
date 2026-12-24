import { ChildhoodController } from './childhood.controller';
import { ChildhoodService } from './childhood.service';

describe('ChildhoodController.deleteChildhoodRatings', () => {
  it('удаляет оценки только текущего пользователя', async () => {
    const deleteMany = jest.fn().mockResolvedValue({ count: 5 });
    const controller = new ChildhoodController(
      new ChildhoodService({ childhoodRating: { deleteMany } } as never),
    );
    await expect(
      controller.deleteChildhoodRatings({ webUser: { userId: 7n } }),
    ).resolves.toEqual({ ok: true });
    expect(deleteMany).toHaveBeenCalledWith({ where: { userId: 7n } });
  });
});
