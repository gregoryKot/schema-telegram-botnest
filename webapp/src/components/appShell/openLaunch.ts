// Что открыть по параметру запуска (кнопка уведомления), кроме приглашения: его показывает EntryFlows.
import type { StartAction } from '../../../../shared/src/host/startParam';
import { requestTasksOpen } from '../../sections/tasks/tasksLaunch';
import { requestSelfMapOpen } from '../../sections/selfMapLaunch';
import { trackDoneNextStep } from '../../sections/today/trackHomeTile';
import type { useOverlays } from './useOverlays';

export function openLaunch(a: StartAction, ov: ReturnType<typeof useOverlays>): void {
  if (a.kind === 'tracker') { ov.setTrackerNeedId(null); ov.setShowTrackerOverlay(true); }
  else if (a.kind === 'ysq') ov.openSchema({ startTest: true });
  else if (a.kind === 'selfmap') requestSelfMapOpen(); // useStartParam уже увёл на /more
  else if (a.kind === 'tasks') requestTasksOpen(a.taskId); // useStartParam уже увёл на /more
  else if (a.kind === 'week') { trackDoneNextStep({ from: 'notice', to: 'week' }); ov.openWeek(); }
  else if (a.kind === 'case') { trackDoneNextStep({ from: 'notice', to: 'case' }); ov.openCase(); }
}
