import { practiceVkProbe } from './probe-practice-vk';
import { ChannelHttpError } from '../../channel/channel-http';

const ENV = { PRACTICE_VK_GROUP: 'club42', PRACTICE_VK_TOKEN: 'tok' };

describe('practiceVkProbe', () => {
  it('без env — зелёная «не настроено», без запроса', async () => {
    const call = jest.fn();
    const r = await practiceVkProbe({}, call).run();
    expect(r.ok).toBe(true);
    expect(call).not.toHaveBeenCalled();
  });

  it('ключ принят — зелёная', async () => {
    const call = jest.fn().mockResolvedValue({ response: [] });
    const r = await practiceVkProbe(ENV, call).run();
    expect(call).toHaveBeenCalledWith(
      'groups.getById',
      { group_id: '42' },
      'tok',
    );
    expect(r.ok).toBe(true);
  });

  it('отказ VK — красная с причиной', async () => {
    const call = jest
      .fn()
      .mockRejectedValue(new ChannelHttpError(5, 'invalid token'));
    const r = await practiceVkProbe(ENV, call).run();
    expect(r.ok).toBe(false);
    expect(r.detail).toContain('invalid token');
  });

  it('живой запрос с повтором, не в /health', () => {
    const p = practiceVkProbe(ENV);
    expect(p.retryOnce).toBe(true);
    expect(p.reportInHealth).toBe(false);
  });
});
