// Смысл окон входа: знак приглашения по его исходу, разбор строки сбоя. Цвета здесь нет — шапка окна
// одна на все (WindowHead).
import { ENTITY_LOOK, OUTCOME_LOOK, type SignKey } from '../../../../shared/src/theme/entityLook';
import type { InvitePreview } from '../../../../shared/src/therapy/useInvitePreview';

/** Слово не встаёт в строку рядом со знаком на телефоне («Присоединиться» 212px при колонке 190–210 на 370–390):
 *  знак — строкой над заголовком, а не перенос по слогам — тот рвал и влезающие. */
export const hasLongWord = (title: string): boolean => /\p{L}{13,}/u.test(title);

/** Знак приглашения по ссылке: пара — свой, терапевт — свой, в том числе «подключение уже есть» и «другой
 *  терапевт»; код не действует — исход «устарело», а не красная строка. */
export function joinSign(isPair: boolean, preview: InvitePreview['state']): SignKey {
  if (isPair) return ENTITY_LOOK.pair.sign;
  return preview === 'invalid' ? OUTCOME_LOOK.wait.sign : ENTITY_LOOK.therapist.sign;
}

/** Сбой одной строкой с сервера («Не получилось присоединиться. Проверь ссылку…») — в PaperAlert
 *  как у остальных окон входа: первая фраза — заголовок, остальное — тише. Текст не меняется. */
export function alertParts(message: string): { title: string; text?: string } {
  const cut = message.search(/[.!?…]\s/);
  if (cut < 0) return { title: message };
  return { title: message.slice(0, cut + 1), text: message.slice(cut + 2) };
}
