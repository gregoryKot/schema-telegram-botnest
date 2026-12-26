import { api, type UserId } from '../../../api';
import type { PlanItemPatch } from '../../../../../shared/src/therapy/plan/planApi';
import type { PlanItem, PlanRubric, PlanStatus } from '../../../../../shared/src/therapy/plan/planItem';
import type { SessionPick } from '../../../../../shared/src/therapy/path/fillSession';
import { trackPlanItemAdded, trackPlanItemStatus } from '../../../../../shared/src/share/planAnalytics';

interface Ctx {
  clientId: UserId;
  alive: { current: boolean };
  run: (id: number | 'new', failText: string, work: () => Promise<void>) => Promise<boolean>;
  patch: (id: number, body: PlanItemPatch, failText?: string) => Promise<boolean>;
  setItems: (fn: (prev: PlanItem[] | null) => PlanItem[] | null) => void;
  replace: (next: PlanItem) => void;
}

/** Правки пунктов по фазам пути и по сессии поверх общего `run` хука плана; контекст — функцией (ref не читается при рендере). */
export function phaseActions(ctx: () => Ctx) {
  /** Новый пункт: в фазе (null — вне фаз), со статусом active — сразу на сессию. */
  const create = async (rubric: PlanRubric, text: string, phaseId: number | null, status?: PlanStatus, sourceAddress?: string) => {
    const { clientId, alive, setItems } = ctx();
    const { items: created } = await api.createPlanItems({
      clientIds: [String(clientId)], rubric, text,
      ...(phaseId !== null && { phaseId }), ...(status && { status }), ...(sourceAddress && { sourceAddress }),
    });
    trackPlanItemAdded(api, rubric, sourceAddress);
    if (alive.current) setItems((prev) => [...(prev ?? []), ...created]);
  };
  const setOne = async (item: PlanItem, status: PlanStatus) => {
    const { alive, replace } = ctx();
    const saved = await api.updatePlanItem(item.id, { status });
    trackPlanItemStatus(api, status, item.phaseId !== null);
    if (alive.current) replace(saved);
  };
  const bring = (pick: SessionPick, phaseId: number | null) => (pick.kind === 'item'
    ? setOne(pick.item, 'active')
    : create(pick.seed.rubric, pick.seed.text, phaseId, 'active', pick.seed.sourceAddress));

  return {
    addToPhase: (phaseId: number | null, rubric: PlanRubric, text: string, status?: PlanStatus) =>
      ctx().run('new', 'Не удалось добавить пункт', () => create(rubric, text, phaseId, status)),
    /** Перенос в фазу (null — «Без фазы»); ответ сервера обновляет пункт. */
    setPhase: async (item: PlanItem, phaseId: number | null) => {
      if (phaseId !== item.phaseId) await ctx().patch(item.id, { phaseId }, 'Не удалось перенести пункт');
    },
    /** «+ на сессию» и переход фазы: дела по очереди становятся active. */
    take: (picks: SessionPick[], phaseId: number | null) => ctx().run('new', 'Не удалось поставить на сессию', async () => {
      for (const pick of picks) await bring(pick, phaseId);
    }),
    /** «×»: пункт возвращается в «намечено», на его место встаёт `next`. */
    swap: (item: PlanItem, next: SessionPick | undefined, phaseId: number | null) => ctx().run(item.id, 'Не удалось убрать с сессии', async () => {
      await setOne(item, 'planned');
      if (next) await bring(next, phaseId);
    }),
  };
}
