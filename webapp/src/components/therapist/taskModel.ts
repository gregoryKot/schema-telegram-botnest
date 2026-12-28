import type { TaskStatus } from '../../../../shared/src/tasks/taskStatus';

// Модель статусов задания — общая с мини-аппом (shared/src/tasks/taskStatus.ts);
// здесь только то, что есть у сайта: классы бейджей и ярлыки статусов.
export {
  SOON_DAYS, STATUS_LABEL, isOpenStatus, orderTasks, taskMeta, taskStatus, type TaskStatus,
} from '../../../../shared/src/tasks/taskStatus';

export const STATUS_BADGE: Record<TaskStatus, string> = {
  done: 'ds-badge ds-badge--ok',
  failed: 'ds-badge ds-badge--line',
  overdue: 'ds-badge ds-badge--warn',
  soon: 'ds-badge ds-badge--warn',
  active: 'ds-badge',
};

/**
 * Тихий ярлык статуса во вкладке «Задания» карточки клиента (b31, принцип 6): бумага, а не цветная таблетка.
 * Оттенки — как колонки доски терапевта (ENTITY_LOOK, «Кабинет терапевта»): ждёт клиента — солома 90,
 * «Выполнено» — шалфей 155, «Не вышло» — персик 56; «Просрочено» — роза 4 и жирнее: заметно без красной заливки,
 * «Скоро срок» — солома, но жирнее «В работе».
 */
export const STATUS_TAG: Record<TaskStatus, { hue: number; strong: boolean }> = {
  active: { hue: 90, strong: false },
  soon: { hue: 90, strong: true },
  overdue: { hue: 4, strong: true },
  done: { hue: 155, strong: false },
  failed: { hue: 56, strong: false },
};
