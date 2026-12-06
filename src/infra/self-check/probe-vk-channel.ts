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
const RENEW =
  'перевыпустить ключ доступа сообщества (права «Стена») и заменить ' +
  `${VK_TOKEN_ENV} в Amvera`;

type Env = Record<string, string | undefined>;
export type VkPost = (
  url: string,
  params: Record<string, string>,
) => Promise<Record<string, unknown>>;

/** Вердикт по телу ответа VK (ошибка приходит с HTTP 200). Чистая функция. */
export function judgeVkTokenReply(body: Record<string, unknown>): ProbeResult {
  const error = body.error as
    { error_code?: number; error_msg?: string } | undefined;
  if (!error) return { ok: true, detail: 'VK принимает ключ сообщества' };
  const code = error.error_code ?? 0;
  const msg = (error.error_msg ?? 'без объяснения').slice(0, 200);
  // 5 — ключ отозван/истёк/неверен, 15 и 27 — ключ не того типа или без прав.
  const fix = [5, 15, 27].includes(code) ? `: ${RENEW}` : '';
  return { ok: false, detail: `VK отказал ключу (код ${code}, ${msg})${fix}` };
}

function failure(e: unknown): ProbeResult {
  const err = e as { message?: string } | null;
  const why = err?.message?.slice(0, 200) ?? 'ошибка';
  return { ok: false, detail: `VK не ответил: ${why}` };
}

/** Что не так с настройкой площадки до сетевого вызова; null — можно звать. */
function configProblem(group?: string, token?: string): ProbeResult | null {
  if (!group && !token) return { ok: true, detail: 'не настроено' };
  if (!token)
    return { ok: false, detail: `задан ${VK_GROUP_ENV}, нет ${VK_TOKEN_ENV}` };
  if (!group)
    return {
      ok: false,
      detail: `задан ${VK_TOKEN_ENV}, нет ${VK_GROUP_ENV} — посты в VK не уходят`,
    };
  return null;
}

export function vkChannelProbe(
  env: Env = process.env,
  post: VkPost = postForm,
): Probe {
  return {
    id: 'vkChannel',
    title: 'Канал ЗВ во VK',
    // Внешняя площадка: её сбой не должен красить /health и смок прода.
    reportInHealth: false,
    retryOnce: true, // живой запрос к api.vk.com (Probe.retryOnce)
    async run() {
      const group = env[VK_GROUP_ENV]?.trim();
      const token = env[VK_TOKEN_ENV]?.trim();
      const problem = configProblem(group, token);
      if (problem) return problem;
      try {
        const body = await post(URL, {
          access_token: token ?? '',
          v: API_VERSION,
        });
        return judgeVkTokenReply(body);
      } catch (e) {
        return failure(e);
      }
    },
  };
}
