// Что уходит вместе с созданием пути: с какой фазы он идёт и первые дела на сессию.
import { fillSession } from '../../../../../../shared/src/therapy/path/fillSession';
import type { PathStartOptions } from '../../../../../../shared/src/therapy/path/pathCreateBody';
import type { PathTemplatePhase } from '../../../../../../shared/src/therapy/path/templates';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { autoRoom } from '../session/sessionModel';

/** Старт в будущем — ни одна фаза не начата. `items` — что уже есть в плане (повторно не создаётся). */
export function pathStart(
  startDate: string, today: string, startPhase: number, tpl: PathTemplatePhase | null,
  items: readonly PlanItem[], titleOf: (address: string) => string | null,
): PathStartOptions {
  if (startDate > today) return {};
  const room = autoRoom(items);
  const picks = room > 0 ? fillSession({ phaseId: -1, tpl, items, titleOf }, room) : [];
  return { startPhase, items: picks.flatMap((p) => (p.kind === 'new' ? [p.seed] : [])) };
}
