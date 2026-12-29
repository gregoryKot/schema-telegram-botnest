// Экраны кабинета вне карточки клиента для skeleton-match.spec.ts: список клиентов и плашка сверки кода.
import type { TherapyClientSummary } from '../../shared/src/types';
import type { CardClaim } from '../../shared/src/therapy/cardClaims';
import { OFFLINE_CLIENT } from './therapistCabinet';

const client = (
  i: number,
  name: string,
  rest: Partial<TherapyClientSummary> = {},
): TherapyClientSummary => ({
  ...(OFFLINE_CLIENT as TherapyClientSummary),
  urlCode: `ghjkmnp${'abcdefhjk'[i]}`,
  name,
  nextSession: '2027-01-11T15:00',
  ...rest,
});

/** Обычная практика: восемь клиентов, две встречи сегодня, один давно молчит. */
export const CLIENTS: TherapyClientSummary[] = [
  client(0, 'Анна Соколова', { nextSession: '2026-12-28T16:00' }),
  client(1, 'Борис', { nextSession: '2026-12-28T18:30' }),
  client(2, 'Вера Климова', {
    offline: false,
    lastActiveDate: '2026-12-10',
    daysSinceActive: 18,
  }),
  ...['Глеб', 'Дарья', 'Елена', 'Жанна', 'Илья'].map((n, i) =>
    client(i + 3, n),
  ),
];

/** Те же клиенты, и никто не молчит: плитки одной высоты. */
export const CALM = CLIENTS.map((c) => ({
  ...c,
  offline: true,
  lastActiveDate: null,
  daysSinceActive: null,
}));

/** «Это тот же человек?» — плашка над списком. */
export const CLAIM: CardClaim = {
  clientUrlCode: 'ghjkmnpc',
  clientName: 'Вера Климова',
  cardId: 7,
  cardName: 'Вера',
};
