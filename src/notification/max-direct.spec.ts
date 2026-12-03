import { maxDirectSender } from './max-direct';

describe('maxDirectSender', () => {
  it('без токена канал выключен', () => {
    expect(maxDirectSender({})).toBeUndefined();
  });

  it('пишет человеку по user_id токеном бота входа', async () => {
    const post = jest.fn().mockResolvedValue({});
    const send = maxDirectSender(
      { MAX_BOT_TOKEN: ' tok ', HEALTHY_ADULT_MAX_TOKEN: 'other' },
      post,
    );
    await send!('9001', 'привет');
    expect(post).toHaveBeenCalledWith(
      'https://platform-api2.max.ru/messages?user_id=9001',
      { text: 'привет' },
      { authorization: 'tok' },
      expect.any(Object),
    );
  });
});
