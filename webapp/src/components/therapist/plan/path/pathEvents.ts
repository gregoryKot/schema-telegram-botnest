import { api } from '../../../../api';
import type { PathStartOptions } from '../../../../../../shared/src/therapy/path/pathCreateBody';
import { trackPlanItemAdded } from '../../../../../../shared/src/share/planAnalytics';
import type { PathPhasePatch } from '../../../../../../shared/src/therapy/path/pathApi';
import type { PathPhase, PathPhaseDraft, TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import { trackPathCreated, trackPathDatesShifted, trackPathPhaseFinished, trackPathPhaseReopened, trackPathPhaseStarted, trackPathTemplateUsed } from '../../../../../../shared/src/share/pathAnalytics';

interface PathCore {
  path: TherapyPath | null | undefined;
  create: (startDate: string, templateId: string | null, phases: PathPhaseDraft[], ownTemplateId?: number, start?: PathStartOptions, quick?: boolean) => Promise<boolean>;
  patchPhase: (id: number, body: PathPhasePatch, failText?: string) => Promise<boolean>;
  shiftPhase: (id: number, weeks: number) => Promise<boolean>;
  advance: (id: number, date: string) => Promise<boolean>;
  reopen: (id: number) => Promise<boolean>;
}

/** Событие — только после успешного ответа сервера. */
const done = (p: Promise<boolean>, track: () => void) => p.then((ok) => { if (ok) track(); return ok; });

/** Правки пути с событиями аналитики (№8): действия над фазой принимают фазу целиком — нужен её ключ шаблона. */
export function withPathEvents<C extends PathCore>(core: C) {
  return {
    ...(core as Omit<C, 'advance'>),
    create: (startDate: string, templateId: string | null, phases: PathPhaseDraft[], ownTemplateId?: number, start?: PathStartOptions, quick?: boolean) =>
      done(core.create(startDate, templateId, phases, ownTemplateId, start), () => {
        // замена только что собранного пути — не новая сборка
        if (start?.replace) return;
        trackPathCreated(api, templateId, quick);
        if (ownTemplateId != null) trackPathTemplateUsed(api);
        if (start?.startPhase != null) trackPathPhaseStarted(api, phases[start.startPhase]?.templatePhaseId ?? null);
        start?.items?.forEach((i) => trackPlanItemAdded(api, i.rubric, i.sourceAddress));
      }),
    startPhase: (phase: PathPhase, date: string) =>
      done(core.patchPhase(phase.id, { startedAt: date }, 'Не удалось начать фазу'), () => trackPathPhaseStarted(api, phase.templatePhaseId)),
    finishPhase: (phase: PathPhase, date: string) =>
      done(core.patchPhase(phase.id, { endedAt: date }, 'Не удалось завершить фазу'), () => trackPathPhaseFinished(api, phase.templatePhaseId)),
    shiftPhase: (id: number, weeks: number) => done(core.shiftPhase(id, weeks), () => trackPathDatesShifted(api)),
    reopen: (id: number) => done(core.reopen(id), () => trackPathPhaseReopened(api)),
    /** Закрыть фазу `phase` днём `date`, следующую (если есть) начать тем же днём. */
    advance: (phase: PathPhase, date: string) =>
      done(core.advance(phase.id, date), () => {
        trackPathPhaseFinished(api, phase.templatePhaseId);
        const next = core.path?.phases.find((p) => p.position > phase.position);
        if (next) trackPathPhaseStarted(api, next.templatePhaseId);
      }),
  };
}
