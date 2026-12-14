import type { TherapyClientSummary } from '../../api';

const LETTERS = 'abcdefghjk';
/** Клиент кабинета для тестов. Код карточки (CLIENT_CODE_RE) по числу фикстуры: минус — префикс «n». */
export const codeOf = (n: number | string): string => {
  const digits = String(n).replace(/\D/g, '').split('').map((d) => LETTERS[Number(d)]).join('');
  return ((String(n).startsWith('-') ? 'n' : 'a').repeat(8) + digits).slice(-8);
};

type Over = Partial<TherapyClientSummary> & { telegramId?: number | string }; // число фикстуры → код, офлайн
export function makeClient({ telegramId, ...over }: Over = {}): TherapyClientSummary {
  return {
    urlCode: codeOf(7), name: null, clientAlias: null, streak: 0, lastActiveDate: null, todayIndex: null,
    recentIndexHistory: [], relationCreatedAt: '2026-01-01T00:00:00.000Z', therapyStartDate: null,
    nextSession: null, meetingDays: [], schemaIds: [], ...over,
    ...(telegramId != null && over.urlCode == null && { urlCode: codeOf(telegramId) }),
    ...(telegramId != null && over.offline == null && Number(telegramId) < 0 && { offline: true }),
  };
}
