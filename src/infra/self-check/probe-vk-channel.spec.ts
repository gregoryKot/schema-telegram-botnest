// Проба ключа сообщества VK (шапка probe-vk-channel.ts): отозванный ключ
// останавливал посты во VK при живом Telegram.
import { readFileSync } from 'fs';
import { join } from 'path';
import { VkPost, judgeVkTokenReply, vkChannelProbe } from './probe-vk-channel';

const recorded = JSON.parse(
  readFileSync(
    join(
      __dirname,
      '../../../test/fixtures/recorded/vk-api-invalid-token.json',
    ),
    'utf8',
  ),
) as Record<string, unknown>;
const ENV = {
  HEALTHY_ADULT_VK_GROUP: '123',
  HEALTHY_ADULT_VK_TOKEN: ' sec-tok ',
};
const replying = (body: Record<string, unknown>): jest.MockedFunction<VkPost> =>
  jest.fn().mockResolvedValue(body);

describe('vkChannelProbe', () => {
  it('записанный отказ VK (код 5) — красная, с подсказкой перевыпустить ключ', async () => {
    const post = replying(recorded);
    const res = await vkChannelProbe(ENV, post).run();
    expect(res.ok).toBe(false);
    expect(res.detail).toContain('код 5');
    expect(res.detail).toContain('перевыпустить ключ доступа сообщества');
    expect(res.detail).not.toContain('sec-tok');
    const [url, params] = post.mock.calls[0];
    expect(url).toBe('https://api.vk.com/method/groups.getTokenPermissions');
    expect(params).toEqual({ access_token: 'sec-tok', v: '5.199' });
  });

  it('ответ без error — зелёная', async () => {
    const res = await vkChannelProbe(ENV, replying({ response: {} })).run();
    expect(res).toEqual({ ok: true, detail: 'VK принимает ключ сообщества' });
  });

  it('сеть упала — красная, не бросает', async () => {
    const post: VkPost = jest.fn().mockRejectedValue(new Error('fetch failed'));
    const res = await vkChannelProbe(ENV, post).run();
    expect(res).toEqual({ ok: false, detail: 'VK не ответил: fetch failed' });
  });

  it('ничего не задано — зелёная «не настроено», без запроса', async () => {
    const post = replying({});
    expect(await vkChannelProbe({}, post).run()).toEqual({
      ok: true,
      detail: 'не настроено',
    });
    expect(post).not.toHaveBeenCalled();
  });

  it('ключ без id группы — красная: площадка молча выключена', async () => {
    const post = replying({});
    const res = await vkChannelProbe(
      { HEALTHY_ADULT_VK_TOKEN: 'x' },
      post,
    ).run();
    expect(res.ok).toBe(false);
    expect(res.detail).toContain('нет HEALTHY_ADULT_VK_GROUP');
    expect(post).not.toHaveBeenCalled();
  });

  it('группа без ключа — красная', async () => {
    const res = await vkChannelProbe(
      { HEALTHY_ADULT_VK_GROUP: '1' },
      replying({}),
    ).run();
    expect(res).toEqual({
      ok: false,
      detail: 'задан HEALTHY_ADULT_VK_GROUP, нет HEALTHY_ADULT_VK_TOKEN',
    });
  });

  it('незнакомый код — без совета про ключ', () => {
    const res = judgeVkTokenReply({
      error: { error_code: 6, error_msg: 'Too many' },
    });
    expect(res.detail).toBe('VK отказал ключу (код 6, Too many)');
  });
});
