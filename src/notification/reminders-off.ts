import { PROACTIVE_TYPES, type NotificationType } from './notification.types';

/** Что снимает выключенный тумблер «Напоминания»: проактивные + практика. */
export const REMINDERS_OFF_CANCEL_TYPES: NotificationType[] = [
  ...PROACTIVE_TYPES,
  'practice_reminder',
];
