import type { TaskStatus } from '../../../../shared/src/tasks/taskStatus';
import { PAPER_HUE } from '../../../../shared/src/theme/paperHue';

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
 * Тихий ярлык статуса во вкладке «Задания» карточки клиента: бумага, а не цветная таблетка; оттенки —
 * как колонки доски терапевта (ENTITY_LOOK). «Просрочено» и «Скоро срок» жирнее: заметно без красной заливки.
 */
export const STATUS_TAG: Record<TaskStatus, { hue: number; strong: boolean }> = {
  active: { hue: PAPER_HUE.straw, strong: false },
  soon: { hue: PAPER_HUE.straw, strong: true },
  overdue: { hue: PAPER_HUE.rose, strong: true },
  done: { hue: PAPER_HUE.sage, strong: false },
  failed: { hue: PAPER_HUE.peach, strong: false },
};
