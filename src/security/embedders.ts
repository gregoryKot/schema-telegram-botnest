// Площадки, открывающие мини-приложение в <iframe>: отсюда строятся и CSP frame-ancestors, и сверка
// SameSite=None-кук (правило №4). Нативные вебвью Telegram iframe не используют и сюда не входят.

export interface Embedder {
  /** Стабильный идентификатор для тестов-сверок. */
  readonly name: string;
  /** Origin'ы родительской страницы — как их понимает CSP (источник хоста). */
  readonly origins: readonly string[];
  /**
   * Сессия внутри этой площадки живёт в кросс-сайтовом iframe, поэтому
   * refresh-кука выдаётся с `SameSite=None` (см. cookieOptions).
   */
  readonly crossSiteSession: boolean;
  /**
   * WebApp.platform клиентов площадки (поле `platform` обмена подписи): по нему
   * вход узнаёт iframe — Sec-Fetch-Site у fetch из фрейма приходит same-origin.
   * Нет поля — точка входа площадки кросс-сайтовая на любой платформе (MAX).
   */
  readonly platforms?: readonly string[];
}

export const EMBEDDERS: readonly Embedder[] = [
  {
    // Мини-приложение MAX открывается iframe'ом на max.ru и поддоменах.
    name: 'max',
    origins: ['https://max.ru', 'https://*.max.ru'],
    crossSiteSession: true,
  },
  {
    // Живые хосты Telegram Web (web., webk., weba.; webz. редиректит): точный список вместо `*.telegram.org`.
    // Новый хост — только с доказательством встраивания + пин в frame-ancestors.invariants.spec.ts.
    name: 'telegram-web',
    origins: [
      'https://web.telegram.org',
      'https://webk.telegram.org',
      'https://weba.telegram.org',
    ],
    crossSiteSession: true,
    platforms: ['web', 'weba', 'webk'], // старый веб, Web A, Web K
  },
];

/** Значение для CSP `frame-ancestors`: сам сайт плюс все встраиватели. */
export function frameAncestors(): string[] {
  return ["'self'", ...EMBEDDERS.flatMap((e) => e.origins)];
}

/** Площадка `name` открывает нас в iframe на этой платформе запуска. */
export function opensInFrame(name: string, platform: unknown): boolean {
  const platforms = EMBEDDERS.find((e) => e.name === name)?.platforms ?? [];
  return typeof platform === 'string' && platforms.includes(platform);
}
