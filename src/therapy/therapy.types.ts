// Общие типы therapy-домена, используемые несколькими сервисами
// (therapy-relations.service.ts и другими читателями через контроллер).

export interface TherapyRelationInfo {
  role: 'therapist' | 'client';
  status: string;
  partnerName: string | null;
  therapistChatUrl?: string | null; // клиенту: чат с терапевтом, null — нет Telegram (Т8)
  code: string;
  nextSession: string | null;
  meetingDays: number[]; // клиенту — дни встреч связи, терапевту — []
  conceptSharedAt?: Date | null; // клиенту — когда терапевт показал схему случая
  pathShown?: boolean; // клиенту — терапевт показал путь терапии (фазы и «мы здесь»)
  asClient?: TherapyRelationInfo; // role 'therapist': его собственный терапевт, если он сам чей-то клиент
}

export interface TherapyClientSummary {
  telegramId: bigint;
  // Постоянный код адреса карточки в кабинете: /cabinet/<urlCode>
  // (TherapyRelation.urlCode; при подключении офлайн-карточки не меняется).
  urlCode: string;
  offline: boolean; // офлайн-карточка без аккаунта (Т8: признак вместо отрицательного id)
  name: string | null;
  clientAlias: string | null;
  memo: string | null; // заметка терапевта «О клиенте»; только в его списке
  streak: number;
  lastActiveDate: string | null; // дни здесь — по календарю клиента (notifyTimezone)
  daysSinceActive: number | null; // 0 — отмечался сегодня у себя; терапевт этого дня не знает
  todayIndex: number | null;
  recentIndexHistory: (number | null)[]; // 14 days, index 0 = client's today
  relationCreatedAt: string;
  therapyStartDate: string | null;
  nextSession: string | null;
  meetingDays: number[];
  schemaIds: string[];
}
