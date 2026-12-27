// Смысл окон первого входа (EntryHead): знак шагов согласий и исходы приглашения. Цвета здесь нет —
// шапка окна белая, знак на лавандовой плашке (entry-flows.css).
import { OUTCOME_LOOK, type EntityId, type SignKey } from '../../../../shared/src/theme/entityLook';
import type { InvitePreview } from '../../../../shared/src/therapy/useInvitePreview';

export type ConsentStep = 'welcome' | 'privacy' | 'not_therapy';

export const CONSENT_STEPS: readonly ConsentStep[] = ['welcome', 'privacy', 'not_therapy'];

/** Вид окна — только знак: оттенок бумаги окну не передаётся. */
export interface WindowLook {
  sign?: SignKey;
  hue?: never;
}

export const CONSENT_LOOK: Record<ConsentStep, WindowLook> = {
  welcome: {},
  privacy: { sign: 'limits' },
  not_therapy: { sign: 'check' },
};

/** Исходы «готово» и «устарело» — знаки OUTCOME_LOOK (done, wait). */
export const JOIN_DONE_LOOK: WindowLook = { sign: OUTCOME_LOOK.done.sign };
export const JOIN_STALE_LOOK: WindowLook = { sign: OUTCOME_LOOK.wait.sign };

/** Слово не встаёт в строку рядом со знаком на телефоне («Присоединиться» 212px при колонке 190–210 на 370–390):
 *  знак — строкой над заголовком (`ef-long`, entry-flows.css), а не перенос по слогам — тот рвал и влезающие. */
export const hasLongWord = (title: string): boolean => /\p{L}{13,}/u.test(title);

/** Шапка приглашения по ссылке: пара — её вид (NeedArt attachment), терапевт — Talk, в том
 *  числе «подключение уже есть» и «другой терапевт»; код не действует — исход «устарело» (знак Cup), а не красная строка; «Доступ открыт» — исход «готово» (знак Check). */
export function joinLook(isPair: boolean, preview: InvitePreview['state'], done = false): EntityId | WindowLook {
  if (done) return JOIN_DONE_LOOK;
  if (isPair) return 'pair';
  return preview === 'invalid' ? JOIN_STALE_LOOK : 'therapist';
}

/** Сбой одной строкой с сервера («Не получилось присоединиться. Проверь ссылку…») — в PaperAlert
 *  как у остальных окон входа: первая фраза — заголовок, остальное — тише. Текст не меняется. */
export function alertParts(message: string): { title: string; text?: string } {
  const cut = message.search(/[.!?…]\s/);
  if (cut < 0) return { title: message };
  return { title: message.slice(0, cut + 1), text: message.slice(cut + 2) };
}
