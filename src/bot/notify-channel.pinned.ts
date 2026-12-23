// Сигнал о безопасности идёт не в один канал (notify-channel.ts), а строкой на
// КАЖДЫЙ, адрес — payload.via: подписку на push может завести и чужая сессия.
import { maxDirectReady } from '../notification/max-direct';
import { notifyChannel, type NotifyChannel } from './notify-channel';

type Addresses = Parameters<typeof notifyChannel>[0];

/** Все каналы, до которых можно достучаться. */
export function reachableChannels(
  s: Addresses,
  maxReady: boolean = maxDirectReady(),
): NotifyChannel[] {
  const out: NotifyChannel[] = [];
  if (s.hasPush) out.push('push');
  if (s.chatId !== null) out.push('telegram');
  if (maxReady && s.maxUserId) out.push('max');
  return out;
}

/** Канал, за которым строка очереди закреплена; без payload.via — undefined. */
export function pinnedChannel(payload: unknown): NotifyChannel | undefined {
  return (payload as { via?: NotifyChannel } | null)?.via;
}

/** Куда слать эту строку: закреплённый канал, пока он жив, иначе обычный выбор. */
export function rowChannel(
  s: Addresses,
  payload: unknown,
  maxReady: boolean,
): NotifyChannel | null {
  const via = pinnedChannel(payload);
  if (!via) return notifyChannel(s, maxReady);
  return reachableChannels(s, maxReady).includes(via) ? via : null;
}
