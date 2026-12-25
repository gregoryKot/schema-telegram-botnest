// «Обзор» за минуту до встречи: что включается у клиента, как подписать план и как прочитать индекс. Чистые функции.
import { buildConceptBrief, type BriefConcept } from '../../../../shared/src/therapy/conceptBrief/conceptBrief';
import type { TherapyPath } from '../../../../shared/src/therapy/path/pathModel';
import { currentPhaseIndex } from '../../../../shared/src/therapy/path/pathPlan';
import { isSessionToday, upcomingSession } from '../../../../shared/src/therapy/upcomingSession';
import { fmtIndex } from '../../../../shared/src/needs/dayIndex';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { fmtDate } from '../../utils/format';
import { pathWeekText } from './plan/path/pathHeadText';
import type { IndexShift } from './overviewWorkModel';

export const RECALL_MODES = 4;
export const RECALL_SCHEMAS = 6;

export interface RecallMode { id: string; name: string; hue?: number; text: string }
export interface Recall {
  modes: RecallMode[];
  schemas: { id: string; name: string }[];
  /** Что не поместилось: «ещё 1 режим и 2 схемы»; поместилось всё — ''. */
  more: string;
}

function moreText(modes: number, schemas: number): string {
  const parts = [
    modes > 0 && `${modes} ${pluralRu(modes, 'режим', 'режима', 'режимов')}`,
    schemas > 0 && `${schemas} ${pluralRu(schemas, 'схема', 'схемы', 'схем')}`,
  ].filter(Boolean);
  return parts.length > 0 ? `ещё ${parts.join(' и ')}` : '';
}

/** Режимы и схемы из концептуализации. Здоровые режимы сюда не входят; первыми — те, что терапевт описал словами. */
export function overviewRecall(concept: BriefConcept | null | undefined, local: BriefConcept): Recall {
  const sections = buildConceptBrief(concept, local, ['modes', 'schemas']);
  const all = (sections.find((s) => s.id === 'modes')?.modes ?? []).filter((m) => m.lane !== 'Здоровый')
    .map((m) => ({ id: m.modeId, name: m.name, hue: m.hue, text: m.manifest.trim() }));
  const modes = [...all.filter((m) => m.text), ...all.filter((m) => !m.text)];
  const schemas = (sections.find((s) => s.id === 'schemas')?.items ?? []).flatMap((i) => (i.ref ? [{ id: i.ref.id, name: i.text }] : []));
  return {
    modes: modes.slice(0, RECALL_MODES),
    schemas: schemas.slice(0, RECALL_SCHEMAS),
    more: moreText(modes.length - RECALL_MODES, schemas.length - RECALL_SCHEMAS),
  };
}

/** Заголовок пунктов плана в работе: встреча сегодня — «Сегодня на сессии», иначе — «На следующую сессию». */
export function sessionPlanTitle(client: { nextSession: string | null; meetingDays?: readonly number[] | null }, today: string): string {
  return isSessionToday(upcomingSession(client.nextSession, client.meetingDays, today), today) ? 'Сегодня на сессии' : 'На следующую сессию';
}

/** Где мы на пути: название идущей фазы и под ним «Фаза 2 · 14-я неделя из 40». Фаза не идёт — только неделя;
 *  пути нет, он грузится или ещё не стартовал — null. */
export function overviewPath(path: TherapyPath | null | undefined, today: string): { title: string; sub?: string } | null {
  if (!path) return null;
  const week = pathWeekText(path.startDate, path.phases, today);
  if (!week) return null;
  const i = currentPhaseIndex(path.phases);
  if (i < 0) return { title: week };
  const name = path.phases[i].name?.trim();
  return name ? { title: name, sub: `Фаза ${i + 1} · ${week}` } : { title: `Фаза ${i + 1}`, sub: week };
}

const SAME_INDEX = 0.5;

/** Индекс словами: «Индекс дня стал выше: 3,8 → 6,6», ниже — что это за число и за какие дни. */
export function indexShiftText({ from, to, fromDay, toDay }: IndexShift): { title: string; sub: string } {
  const word = Math.abs(to - from) < SAME_INDEX ? 'почти тот же' : to > from ? 'стал выше' : 'стал ниже';
  return {
    title: `Индекс дня ${word}: ${fmtIndex(from)} → ${fmtIndex(to)}`,
    sub: `средняя оценка пяти потребностей, из 10 · ${fmtDate(fromDay)} → ${fmtDate(toDay)}`,
  };
}
