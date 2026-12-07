// Ключ сообщества VK для канала ЗВ глазами площадки. Публикация в VK встала
// 24.11.2026 при живом Telegram; отозванный или истёкший ключ виден только
// в момент поста. Проба зовёт дешёвый groups.getTokenPermissions тем же
// ключом и тем же клиентом, что wall.post (src/channel/targets/vk.target.ts).
//
// Успешное тело не разбираем: записан только ответ-ошибка
// (test/fixtures/recorded/vk-api-invalid-token.json), правило №23.
import { postForm } from '../../channel/channel-http';
import { Probe, ProbeResult } from './types';

const URL = 'https://api.vk.com/method/groups.getTokenPermissions';
const API_VERSION = '5.199';
export const VK_GROUP_ENV = 'HEALTHY_ADULT_VK_GROUP';
export const VK_TOKEN_ENV = 'HEALTHY_ADULT_VK_TOKEN';

/** Сообщество, чей ключ проверяем: канал ЗВ или сообщество практики (анонс статей). */
export interface VkProbeSpec {
  id: string;
  title: string;
  groupEnv: string;
  tokenEnv: string;
}
const CHANNEL: VkProbeSpec = {
  id: 'vkChannel',
  title: 'Канал ЗВ во VK',
  groupEnv: VK_GROUP_ENV,
  tokenEnv: VK_TOKEN_ENV,
};
export const PRACTICE_VK: VkProbeSpec = {
  id: 'practiceVk',
  title: 'VK-сообщество практики: анонс статей',
  groupEnv: 'PRACTICE_VK_GROUP',
  tokenEnv: 'PRACTICE_VK_TOKEN',
};

type Env = Record<string, string | undefined>;
export type VkPost = (
  url: string,
  params: Record<string, string>,
) => Promise<Record<string, unknown>>;

/** Вердикт по телу ответа VK (ошибка приходит с HTTP 200). Чистая функция. */
export function judgeVkTokenReply(
  body: Record<string, unknown>,
  tokenEnv = VK_TOKEN_ENV,
): ProbeResult {
  const error = body.error as
    { error_code?: number; error_msg?: string } | undefined;
  if (!error) return { ok: true, detail: 'VK принимает ключ сообщества' };
  const code = error.error_code ?? 0;
  const msg = (error.error_msg ?? 'без объяснения').slice(0, 200);
  // 5 — ключ отозван/истёк/неверен, 15 и 27 — ключ не того типа или без прав.
  const renew = `перевыпустить ключ доступа сообщества (права «Стена») и заменить ${tokenEnv} в Amvera`;
  const fix = [5, 15, 27].includes(code) ? `: ${renew}` : '';
  return { ok: false, detail: `VK отказал ключу (код ${code}, ${msg})${fix}` };
}

function failure(e: unknown): ProbeResult {
  const err = e as { message?: string } | null;
  const why = err?.message?.slice(0, 200) ?? 'ошибка';
  return { ok: false, detail: `VK не ответил: ${why}` };
}

/** Что не так с настройкой площадки до сетевого вызова; null — можно звать. */
function configProblem(
  spec: VkProbeSpec,
  group?: string,
  token?: string,
): ProbeResult | null {
  const { groupEnv, tokenEnv } = spec;
  if (!group && !token) return { ok: true, detail: 'не настроено' };
  if (!token)
    return { ok: false, detail: `задан ${groupEnv}, нет ${tokenEnv}` };
  if (!group)
    return {
      ok: false,
      detail: `задан ${tokenEnv}, нет ${groupEnv} — посты в VK не уходят`,
    };
  return null;
}

export function vkChannelProbe(
  env: Env = process.env,
  post: VkPost = postForm,
  spec: VkProbeSpec = CHANNEL,
): Probe {
  return {
    id: spec.id,
    title: spec.title,
    // Внешняя площадка: её сбой не должен красить /health и смок прода.
    reportInHealth: false,
    retryOnce: true, // живой запрос к api.vk.com (Probe.retryOnce)
    async run() {
      const group = env[spec.groupEnv]?.trim();
      const token = env[spec.tokenEnv]?.trim();
      const problem = configProblem(spec, group, token);
      if (problem) return problem;
      try {
        const body = await post(URL, {
          access_token: token ?? '',
          v: API_VERSION,
        });
        return judgeVkTokenReply(body, spec.tokenEnv);
      } catch (e) {
        return failure(e);
      }
    },
  };
}
