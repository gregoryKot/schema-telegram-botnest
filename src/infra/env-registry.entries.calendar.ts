// Записи реестра env-переменных (см. env-registry.ts) — личные календари
// владельца: iCloud (CalDAV) и Google (iCal-лента) для занятости записи.
import { EnvVarSpec, formats } from './env-registry';

export const CALENDAR_ENV_ENTRIES: EnvVarSpec[] = [
  {
    name: 'APPLE_APP_PASSWORD',
    purpose:
      'Пароль приложения для CalDAV iCloud — вместе с APPLE_ID включает личный календарь.',
    requiredInProd: false,
    format: formats.nonEmpty,
    group: 'booking',
  },
  {
    name: 'APPLE_CALDAV_URL',
    purpose:
      'Явный адрес коллекции календаря iCloud — без него используется автообнаружение.',
    requiredInProd: false,
    format: formats.url,
    group: 'booking',
  },
  {
    name: 'APPLE_CALENDAR_NAME',
    purpose: 'Имя календаря iCloud для выбора среди нескольких — опционально.',
    requiredInProd: false,
    format: formats.nonEmpty,
    group: 'booking',
  },
  {
    name: 'APPLE_ID',
    purpose:
      'Apple ID (email) для CalDAV — без него личный календарь в слотах записи не учитывается.',
    requiredInProd: false,
    format: formats.email,
    group: 'booking',
  },
  {
    name: 'CALENDAR_BLOCK_SLOTS',
    purpose:
      '«true» — занятые в личном календаре часы скрываются из слотов и не принимаются запросом записи (409); календарь не прочитан — слотов нет и запись закрыта (503 CALENDAR_UNAVAILABLE).',
    requiredInProd: false,
    format: formats.oneOf(['true', 'false']),
    group: 'booking',
  },
  {
    name: 'GOOGLE_CALENDAR_ICS_URL',
    purpose:
      'СЕКРЕТ: «Секретный адрес в формате iCal» основного Google-календаря — его события тоже занимают слоты записи (вместе с CALENDAR_BLOCK_SLOTS=true). Адрес сам даёт доступ к календарю: в логи и ответы не попадает.',
    requiredInProd: false,
    format: formats.url,
    group: 'booking',
  },
];
