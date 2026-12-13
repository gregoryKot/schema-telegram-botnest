// Т8 (В): клиенту хватит признака «от терапевта», терапевту — карточки, открытой по коду;
// числовые id пары в задании не уходят.

/** Задание в ответе: без `userId`; `assignedBy` — признак «от терапевта», а не его id. */
export function taskView<T extends { userId: unknown; assignedBy: unknown }>(
  task: T,
): Omit<T, 'userId' | 'assignedBy'> & { assignedBy: 'therapist' | null } {
  const { userId: _u, assignedBy, ...rest } = task;
  return { ...rest, assignedBy: assignedBy == null ? null : 'therapist' };
}
