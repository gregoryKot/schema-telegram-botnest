// Анонс статей на стену VK-сообщества практики (№21): живой groups.getById
// ключом сообщества. Отозванный ключ иначе всплыл бы только молчанием стены.
// В /health не идёт: сбой VK — не недоступность сайта.
import { vkCall } from '../../channel/targets/vk.target';
import { describeHttpError } from '../../channel/channel-http';
import { practiceVkConfig } from '../../articles/practice-vk-announce';
import { Probe } from './types';

type Env = Record<string, string | undefined>;
export type VkCall = typeof vkCall;

export function practiceVkProbe(env?: Env, call: VkCall = vkCall): Probe {
  return {
    id: 'practiceVk',
    title: 'VK-сообщество практики: ключ для анонса статей',
    reportInHealth: false,
    retryOnce: true,
    async run() {
      const cfg = practiceVkConfig(env);
      if (!cfg)
        return {
          ok: true,
          detail: 'не настроено (нет PRACTICE_VK_GROUP/PRACTICE_VK_TOKEN)',
        };
      try {
        await call('groups.getById', { group_id: cfg.groupId }, cfg.token);
        return { ok: true, detail: `VK принял ключ сообщества ${cfg.groupId}` };
      } catch (e) {
        return {
          ok: false,
          detail: `VK не принял ключ сообщества практики: ${describeHttpError(e).slice(0, 200)} — анонсы статей не уходят`,
        };
      }
    },
  };
}
