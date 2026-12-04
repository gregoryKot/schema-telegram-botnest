// Реестр env (env-registry.ts), группа infra: ключи поисковиков для блока
// «Поисковики» в /stats (src/search-console/); → PLATFORM_ENV_ENTRIES.
import { EnvVarSpec, formats } from './env-registry';

export const SEARCH_ENV_ENTRIES: EnvVarSpec[] = [
  {
    name: 'YANDEX_WEBMASTER_TOKEN',
    purpose:
      'OAuth-токен Яндекс.Вебмастера — ночной снимок «Поисковики» для /stats ' +
      '(страницы в индексе, показы, клики, запросы); без него Яндекс в блоке пуст.',
    requiredInProd: false,
    format: formats.nonEmpty,
    group: 'infra',
  },
  {
    name: 'GOOGLE_SEARCH_CONSOLE_KEY',
    purpose:
      'Ключ сервисного аккаунта Google (JSON или base64) — ночной снимок ' +
      '«Поисковики» для /stats из Search Console; без него Google в блоке пуст.',
    requiredInProd: false,
    format: formats.nonEmpty,
    group: 'infra',
  },
  {
    name: 'BING_WEBMASTER_API_KEY',
    purpose:
      'Ключ API Bing Webmaster — ночной снимок «Поисковики» для /stats ' +
      '(индекс, показы, клики, запросы); без него Bing в блоке пуст.',
    requiredInProd: false,
    format: formats.nonEmpty,
    group: 'infra',
  },
];
