import { Injectable } from '@nestjs/common';
import type { ChannelPost, ChannelTarget } from '../channel-target';
import { ChannelHttpError, describeHttpError, postForm } from '../channel-http';

/** id сообщества (без минуса). Без него площадка выключена. */
const GROUP_ENV = 'HEALTHY_ADULT_VK_GROUP';
/** Ключ доступа сообщества из настроек группы (права «Стена»). */
const TOKEN_ENV = 'HEALTHY_ADULT_VK_TOKEN';
const API = 'https://api.vk.com/method';
const API_VERSION = '5.199';

/** «-123», «club123», «123» → «123»; пусто → null. */
export function vkGroupId(raw: string | undefined): string | null {
  const id = raw?.trim().replace(/^-|^club/, '');
  return id || null;
}

/** Вызов метода VK от имени сообщества; ответ-отказ бросается как ChannelHttpError. */
export async function vkCall(
  method: string,
  params: Record<string, string>,
  token: string,
): Promise<Record<string, unknown>> {
  const res = await postForm(`${API}/${method}`, {
    ...params,
    access_token: token,
    v: API_VERSION,
  });
  // VK отвечает 200 и на отказ: ошибка лежит в теле, а не в статусе.
  const error = res.error as
    { error_code?: number; error_msg?: string } | undefined;
  if (error)
    throw new ChannelHttpError(
      error.error_code ?? 0,
      error.error_msg ?? 'VK отказал без объяснения',
    );
  return res;
}

/** Пост на стену своего сообщества от его имени (общий для канала ЗВ и анонса статей). */
export async function vkWallPost(
  groupId: string,
  token: string,
  text: string,
): Promise<void> {
  await vkCall(
    'wall.post',
    { owner_id: `-${groupId}`, from_group: '1', message: text },
    token,
  );
}

/**
 * ВКонтакте: пост на стену сообщества от имени сообщества. Токен берётся в
 * настройках самой группы — согласование приложения с VK нужно только для
 * постинга в чужие стены, а сюда постим в свою.
 */
@Injectable()
export class VkChannelTarget implements ChannelTarget {
  readonly platform = 'vk';
  readonly title = 'ВКонтакте';
  readonly envKey = GROUP_ENV;

  destination(): string | null {
    const id = vkGroupId(process.env[GROUP_ENV]);
    return id ? `club${id}` : null;
  }

  async send(post: ChannelPost, destination: string): Promise<void> {
    const token = process.env[TOKEN_ENV]?.trim();
    if (!token) throw new Error(`нет ${TOKEN_ENV} — ключа доступа сообщества`);
    await vkWallPost(destination.replace('club', ''), token, post.text);
  }

  explain(err: unknown): string {
    return `${describeHttpError(err)}\nПроверь ключ доступа сообщества (нужны права на стену) и id группы.`;
  }
}
