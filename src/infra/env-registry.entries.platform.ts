// Реестр env (env-registry.ts), группа infra: площадка, сайт, супервизор, веб-пуши; → INFRA_ENV_ENTRIES.
import { EnvVarSpec, formats } from './env-registry';
import { SUPERVISOR_ENV_ENTRIES } from './env-registry.entries.supervisor';
import { PUSH_ENV_ENTRIES } from './env-registry.entries.push';
import { SEARCH_ENV_ENTRIES } from './env-registry.entries.search';
import { INDEXNOW_KEY_RE } from '../indexnow/indexnow.config';

export const PLATFORM_ENV_ENTRIES: EnvVarSpec[] = [
  ...SUPERVISOR_ENV_ENTRIES,
  ...PUSH_ENV_ENTRIES,
  ...SEARCH_ENV_ENTRIES,
  {
    name: 'INDEXNOW_KEY',
    purpose:
      'Ключ IndexNow — сайт отдаёт его файлом /<ключ>.txt и сообщает Яндексу ' +
      'и Bing о новых и правленых страницах; без него пинга нет.',
    requiredInProd: false,
    format: (value: string): string | null =>
      INDEXNOW_KEY_RE.test(value)
        ? null
        : 'ожидалось 8–128 знаков: латиница, цифры, дефис',
    group: 'infra',
  },
  {
    name: 'SITE_URL',
    purpose:
      'Адрес сайта для ссылок в уведомлениях о записи — дефолт kotlarewski.gr.',
    requiredInProd: false,
    format: formats.url,
    group: 'infra',
  },
];
