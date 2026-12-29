// Документ «Концептуализация»: одна модель для экрана и PDF. Пустое не показывается; `to` — вопрос, где это записано.
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import type { ClientDetail } from '../../clientSheetTypes';
import { dateStringParts } from '../../../../../../shared/src/utils/calendarDate';
import { fmtDateFull, todayStr } from '../../../../../../shared/src/utils/format';
import { pluralRu } from '../../../../../../shared/src/utils/pluralRu';
import { filled, lines, modeName, schemaName, type FcCaseModel, type FcItem, type FcPart } from '../fcCaseBase';
import type { Doc } from '../fcTypes';
import { FORM_CHAPTERS } from './formChapters';
import { DONE_FIELDS, donePlan, openPlan } from './formPlan';
import { FORM_CHILD, FORM_COPING, FORM_CRITIC } from './formQuestions';
import { tabModeText } from './formTab';

/** «5 месяцев, 18 сессий»: из начала терапии и числа записей. Чего нет, того нет и в строке. */
export function therapyLength(start: string | null | undefined, sessions: number, today = todayStr()): string {
  const from = start ? dateStringParts(start) : null;
  const to = dateStringParts(today);
  const months = from && to ? (to.year - from.year) * 12 + to.month - from.month - (to.day < from.day ? 1 : 0) : -1;
  return [
    months === 0 ? 'меньше месяца' : months > 0 ? `${months} ${pluralRu(months, 'месяц', 'месяца', 'месяцев')}` : '',
    sessions > 0 ? `${sessions} ${pluralRu(sessions, 'сессия', 'сессии', 'сессий')}` : '',
  ].filter(Boolean).join(', ');
}

export const therapyFacts = (detail: Pick<ClientDetail, 'selectedClient' | 'notesPage'>) =>
  therapyLength(detail.selectedClient?.therapyStartDate, detail.notesPage.total);

const NO_DETAILS = 'Подробностей пока нет';
const one = (to: string, head: string, text: string | undefined): FcItem => ({ to, head, lines: lines(['', text]) });
const names = (ids: string[], name: (id: string) => string) => ids.map(name).join(', ');

function modes(d: Doc): FcItem[] {
  const child = FORM_CHILD.value(d);
  const coping = FORM_COPING.value(d);
  return [
    ...child.map((id): FcItem => ({ to: `f-child-${id}`, head: modeName(id), lines: lines(['', tabModeText(id, 'manifest').value(d) || NO_DETAILS]) })),
    one('f-needs', 'Потребности', d.tab?.unmetNeeds),
    { to: 'f-copings', head: 'Копинги', lines: lines(['', names(coping, modeName)], [coping.length ? 'На сессии и в жизни' : '', d.tab?.copingStyles]) },
    ...FORM_CRITIC.value(d).map((id): FcItem => ({
      to: `f-critic-${id}`, head: modeName(id),
      lines: lines(['Говорит', tabModeText(id, 'manifest').value(d)], ['Откуда', tabModeText(id, 'origin').value(d)]),
    })).map((item) => (item.lines?.length ? item : { ...item, lines: lines(['', NO_DETAILS]) })),
  ];
}

function work(d: Doc, plan: readonly PlanItem[]): FcItem[] {
  const w = d.work ?? {};
  return [
    { to: 'f-client', head: 'Что клиент делает сам', lines: lines(['Уже сделано', w.clientDid], ['Может сделать', w.clientCan]) },
    { to: 'f-goal', head: 'Цель и план', lines: lines(['Цель', d.tab?.goals], ['План', w.plan?.trim() || openPlan(plan).join('\n')]) },
    { to: 'f-done', head: 'Что сделано', lines: lines(...DONE_FIELDS.map((f): [string, string] => [f.label, w[f.key]?.trim() || donePlan(plan, f.rubrics).join('\n')])) },
    one('f-hard', 'Трудности терапевта', w.hard),
  ];
}

export function formCase(d: Doc, plan: readonly PlanItem[]): FcCaseModel {
  const p = d.person ?? {};
  const w = d.work ?? {};
  const items: Record<string, FcItem[]> = {
    'f-request': [
      { to: 'f-who', head: 'Клиент', lines: lines(['Возраст', p.age], ['Пол и особенности', p.features]) },
      one('f-complaint', 'Жалоба словами клиента', p.reasonFirst),
      one('f-ask', 'Запрос', d.tab?.currentProblems),
      one('f-problem', 'Предполагаемая проблема', w.problem),
    ],
    'f-schemas': [
      one('f-schemas', 'Схемы', names(d.tab?.schemaIds ?? [], schemaName)),
      one('f-memories', 'Воспоминания', d.tab?.earlyExperience),
    ],
    'f-modes': modes(d),
    'f-life': [
      { to: 'f-behavior', head: 'Трудная ситуация', lines: lines(['Что запускает', d.tab?.triggers], ['Как поступает', w.behavior], ['Как сменяются режимы', d.tab?.modeTransitions]) },
      { to: 'f-result', head: 'Чем заканчивается', lines: lines(['Для клиента', w.resultSelf], ['Для людей рядом', w.resultOthers]) },
    ],
    'f-work': work(d, plan),
    'f-super': (d.supervision?.items ?? []).flatMap((s, i, all) => {
      const which = [all.length > 1 ? `Супервизия ${i + 1}` : '', s.date ? fmtDateFull(s.date) : ''].filter(Boolean).join(', ');
      return [
        { to: `f-super-${s.id}`, head: which || 'До супервизии', lines: lines(['Запрос', s.request], ['Уточнённый запрос', s.reframed], ['Своё решение', s.solution]) },
        { to: `f-super-after-${s.id}`, head: 'После супервизии', lines: lines(['Рекомендации', s.advice], ['Что сделано', s.actions]) },
      ];
    }),
  };
  const parts = FORM_CHAPTERS.map((c): FcPart => ({ id: c.id, title: c.title, hue: c.hue, items: filled(items[c.id]) })).filter((x) => x.items.length > 0);
  return { schemas: [], copings: [], parts, scales: '' };
}
