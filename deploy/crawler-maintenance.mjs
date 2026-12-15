// Техработы для поискового робота: 503 + Retry-After вместо 200 с noindex.
// Человеку front отдаёт 200 (страница перепроверяет себя сама), а робот,
// получивший 200 + noindex, выкидывает страницу из индекса: Яндекс записал
// «запрещён тегом noindex» статье и тестам, попав на перезапуск.
// Только встроенные модули Node: front обязан подниматься при сломанной сборке.

// «Имя/версия» у ботов (Googlebot/2.1, YandexBot/3.0, Applebot/0.1) и отдельные
// имена без такого хвоста. «bot» без «/» не берём: телефон CUBOT, приложение
// YandexSearch и YaBrowser — люди.
const CRAWLER_UA =
  /(?:bot|crawler|spider)\/\d|bingbot|slurp|yandex(?!search|browser)\w*\/|google-?(?:inspectiontool|other)/i;

export const isCrawler = (ua) => CRAWLER_UA.test(ua ?? '');

export const CRAWLER_RETRY_AFTER_S = 300;

/** Тот же сырой ответ техработ, но со статусом 503 и Retry-After. */
export function forCrawler(response) {
  const end = response.indexOf('\r\n');
  if (end === -1) return response;
  return Buffer.concat([
    Buffer.from(
      `HTTP/1.1 503 Service Unavailable\r\nRetry-After: ${CRAWLER_RETRY_AFTER_S}`,
      'latin1',
    ),
    response.subarray(end),
  ]);
}
