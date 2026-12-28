// Вид кабинета терапевта (b29; docs/design/APP_2026-11.md, «ENTITY_LOOK словами», абзац «Кабинет
// терапевта»): какой знак у плиток дисклеймера, какая бумага и знак у приглашений и бывших клиентов.
// Одна таблица на экраны кабинета — экран не выбирает вид на месте.
import type { Look, SignKey } from '../../../../shared/src/theme/entityLook';
import { PAPER_HUE } from '../../../../shared/src/theme/paperHue';

/** Знак плитки дисклеймера: ключ реестра SignArt или знак продукта (вход — BrandMark). */
export type PrivacySign = SignKey | 'brand';
export type PrivacyTile = 'encrypt' | 'access' | 'login' | 'delete';
/** Плитки 2×2 дисклеймера приватности (экран-окно: без оттенков, различаются знаком и словами). */
export const PRIVACY_TILE_LOOK: readonly { key: PrivacyTile; sign: PrivacySign }[] = [
  { key: 'encrypt', sign: 'limits' },
  { key: 'login', sign: 'brand' },
  { key: 'delete', sign: 'check' },
  { key: 'access', sign: 'talk' },
];

/** Приглашения («Ждут подключения») — Talk; «тот же человек» (сверка карточки) — Join. */
export const INVITE_SIGN: SignKey = 'talk';
export const CLAIM_SIGN: SignKey = 'join';

/** «Приглашения и архив» «Клиентов»: ждут подключения — знак Chatter, бывшие клиенты — Horizon. Плитки тихие:
 *  оттенок здесь не красит лист. Оттенок плитки клиента — clientStateLook.ts. */
export const INVITES_LOOK = { hue: PAPER_HUE.straw, sign: 'chatter' } as const satisfies Look;
export const FORMER_LOOK = { hue: PAPER_HUE.plum, sign: 'horizon' } as const satisfies Look;
