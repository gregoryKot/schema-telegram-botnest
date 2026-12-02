// Страница ссылок kotlarewski.gr/privet: кнопка записи и строки таблицы сверху вниз. Поменять адрес,
// подпись или текст раскрытой строки — правка одной строки здесь или в linksPlaces.ts (площадки-зеркала).
import { TG_URL } from '../landing/constants';
import type { LinkItem } from './linksModel';
import { HEALTHY_ADULT_PLACES, PROJECT_PLACES, SCHEMA_CHANNEL_PLACES } from './linksPlaces';

export const BOOKING = { title: 'Записаться на консультацию', note: 'Первая встреча бесплатно · 15 минут', main: { id: 'booking', href: '/#booking' } } as const;

export const LINKS: readonly LinkItem[] = [
  { label: 'Обо мне', title: 'Как я работаю', main: { id: 'about', href: '/' } },
  {
    label: 'Приложение', title: 'Всё по схеме', main: { id: 'project', href: 'https://schemehappens.ru' }, cta: 'Открыть приложение',
    placesName: 'Бот «Всё по схеме»', places: PROJECT_PLACES,
    text: ['Приложение для себя и рабочий кабинет для терапевтов.',
      'Для себя – трекер потребностей, дневники схем и режимов, тест на схемы и практики. Для терапевтов – кабинет: клиенты, концептуализация случая, задания между сессиями. Бесплатно и без рекламы.'],
  },
  {
    label: 'Канал', title: 'О схема-терапии', placesName: 'Канал о схема-терапии', places: SCHEMA_CHANNEL_PLACES,
    text: ['Здесь делюсь своим путём в схема-терапии и тем, что знаю о ней: как устроены схемы и режимы и что помогает на практике.'],
  },
  { label: 'Читать', title: 'Статьи', main: { id: 'articles', href: '/articles' } },
  {
    label: 'На каждый день', title: 'Здоровый Взрослый', places: HEALTHY_ADULT_PLACES,
    text: ['Та часть внутри, которая заботится о наших потребностях и останавливает Критика. Канал помогает слышать её чаще.',
      'Утром и вечером – короткое послание голосом Здорового Взрослого. Например:'],
    // Цитаты — из пула канала (src/bot/healthy-adult.data.ts), без обращения на «ты».
    quotes: ['Не всё нужно понять сегодня. Часть можно оставить непонятой и лечь спать.', 'Можно передумать. Решение, которое перестало подходить, не приговор.'],
  },
  { label: 'Связь', title: 'Написать лично', main: { id: 'write', href: TG_URL } },
];
