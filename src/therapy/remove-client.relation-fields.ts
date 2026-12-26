// Записи терапевта о клиенте на самой строке связи (remove-client.ts): строка
// связи с аккаунтом остаётся, эти поля стираются.
export const WIPED_RELATION_FIELDS = {
  therapistMemo: null,
  clientAlias: null,
  therapyStartDate: null,
  nextSession: null,
  meetingDays: [],
};
