// Личное сообщение человеку в MAX — третий канал очереди уведомлений после
// push и Telegram (telegram.schedule-queue.max.ts). Тот же Bot API и корень
// доверия, что у публикации в канал (src/channel/targets/max.target.ts), но
// адрес — user_id, а не chat_id. Токен — тот же бот, что подписывает вход в
// мини-апп (MAX_TOKEN_ENVS): с ним человек и знаком. Живую пробу хоста и
// токена держит src/infra/self-check/probe-max.ts (правило №21).
import { postJson } from '../channel/channel-http';
import { maxDispatcher } from '../channel/targets/max-ca';
import { MAX_TOKEN_ENVS } from '../infra/self-check/probe-max';

const API = 'https://platform-api2.max.ru/messages';

export type MaxDirectSend = (maxUserId: string, text: string) => Promise<void>;

type Post = typeof postJson;

/** Есть ли токен бота MAX — без него канал выключен (экран и планировщик). */
export function maxDirectReady(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return MAX_TOKEN_ENVS.some((k) => !!env[k]?.trim());
}

/** Отправитель в MAX или undefined, если токена нет — канал выключен. */
export function maxDirectSender(
  env: Record<string, string | undefined> = process.env,
  post: Post = postJson,
): MaxDirectSend | undefined {
  const token = MAX_TOKEN_ENVS.map((k) => env[k]?.trim()).find(Boolean);
  if (!token) return undefined;
  return async (maxUserId, text) => {
    await post(
      `${API}?user_id=${encodeURIComponent(maxUserId)}`,
      { text },
      { authorization: token },
      { dispatcher: maxDispatcher() },
    );
  };
}
