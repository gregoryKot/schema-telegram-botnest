// Правила расписания для спеков на фейковой Prisma: book() принимает только слот
// сетки. Пн 10:00–19:00 МСК; пн 2026-07-13 16:00 МСК (13:00Z) лежит на обеих сетках.
export const RULE = {
  id: 1,
  dayOfWeek: 1,
  startHour: 10,
  startMinute: 0,
  endHour: 19,
  endMinute: 0,
  sessionDuration: 50,
  bufferMin: 10,
  timezone: 'Europe/Moscow',
  isActive: true,
};

export const RULE_15 = { ...RULE, id: 2, sessionDuration: 15, bufferMin: 0 };

export const RULES = [RULE, RULE_15];
