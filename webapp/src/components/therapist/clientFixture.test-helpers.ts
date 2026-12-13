// Клиент из списка кабинета для тестов: ключ — код карточки (CLIENT_CODE_RE), выводится из числа фикстуры.
import type { TherapyClientSummary } from '../../api';

const LETTERS = 'abcdefghjk';
/** Код карточки (формат CLIENT_CODE_RE) по числу фикстуры: разные числа — разные коды, минус — префикс «n». */
export const codeOf = (n: number | string): string => {
  const digits = String(n).replace(/\D/g, '').split('').map((d) => LETTERS[Number(d)]).join('');
  return ((String(n).startsWith('-') ? 'n' : 'a').repeat(8) + digits).slice(-8);
};

/** `telegramId` — только число фикстуры: из него код и признак офлайна; в объект не попадает. */
export function makeClient(
  { telegramId, ...over }: Partial<TherapyClientSummary> & { telegramId?: number | string } = {},
): TherapyClientSummary {
  return {
    urlCode: codeOf(7), name: null, clientAlias: null, streak: 0, lastActiveDate: null, todayIndex: null,
    recentIndexHistory: [], relationCreatedAt: '2026-01-01T00:00:00.000Z', therapyStartDate: null,
    nextSession: null, meetingDays: [], schemaIds: [], ...over,
    ...(telegramId != null && over.urlCode == null && { urlCode: codeOf(telegramId) }),
    ...(telegramId != null && over.offline == null && Number(telegramId) < 0 && { offline: true }),
  };
}
