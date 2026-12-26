// «Весь случай», главы 5–8: режимы, случаи, «мы с клиентом», цели.
import { FC_QUALITIES } from '../../../../../shared/src/therapy/fullConcept/ids';
import type { FcRating } from '../../../../../shared/src/therapy/fullConcept/types';
import { filled, lines, modeName, schemaName, type FcItem } from './fcCaseBase';
import { QUALITY_NAMES } from './questionsModes';
import type { Doc } from './fcTypes';

const LEVELS: [number | undefined, string][] = [[3, 'Опора'], [2, 'Местами'], [1, 'Пока слабо'], [undefined, 'Без отметки']];
const tags = (...ids: (string[] | undefined)[]) => ids.flatMap((l) => l ?? []).map(modeName);

function healthy(d: Doc): FcItem {
  const all = d.modes?.healthy;
  return {
    to: 'healthy', head: 'Здоровый Взрослый',
    lines: LEVELS.flatMap(([level, label]) => lines([label, FC_QUALITIES.flatMap((q) => {
      const { level: own, note } = all?.[q] ?? {};
      const example = note?.trim();
      if ((own || undefined) !== level || (!level && !example)) return [];
      return `${QUALITY_NAMES[q]}${example ? ` — ${example}` : ''}`;
    }).join('; ')])),
  };
}

function modes(d: Doc): FcItem[] {
  const m = d.modes ?? {};
  const happy = m.happy ?? {};
  return [
    ...filled([
      { to: 'happy', head: 'Счастливый Ребёнок', lines: lines(['Непосредственность', happy.spontaneity], ['Игра', happy.play], ['Творчество', happy.creativity]) },
      healthy(d),
    ]),
    // Выбранный режим — уже запись, даже без описания.
    ...(m.child ?? []).flatMap((c): FcItem[] => (c.modeId ? [{
      to: `child-${c.modeId}`, head: modeName(c.modeId), tags: (c.schemaIds ?? []).map(schemaName),
      lines: lines(['Что запускает', c.trigger], ['Как переживается', c.experience], ['Дальше копинг', c.copingModeId && modeName(c.copingModeId)]),
    }] : [])),
    ...(m.critics ?? []).map((c): FcItem => ({ to: `critic-${c.modeId}`, head: modeName(c.modeId), lines: lines(['Послание', c.message]) })),
    ...(m.copings ?? []).map((c): FcItem => ({
      to: `coping-${c.modeId}`, head: modeName(c.modeId), tags: (c.schemaIds ?? []).map(schemaName),
      lines: lines(['Когда включается', c.situation], ['Что делает', c.behavior], ['От чего защищает', c.protects], ['Ценность', c.value], ['Чем вредит', c.cost]),
    })),
  ];
}

function cycles(d: Doc): FcItem[] {
  return (d.cycles?.items ?? []).map((c, i): FcItem => ({
    to: `cycle-${c.id}`, head: `Случай ${i + 1}`,
    lines: lines(
      ['Что случилось', c.event], ['Что поднялось', tags(c.childModeIds, c.criticModeIds).join(', ')],
      ['Чем закрылось', tags(c.copingModeIds).join(', ')], ['Порядок', c.sequence], ['Чем кончилось', c.effect],
      ['Что укрепилось', c.schemaId && schemaName(c.schemaId)], ['Почему', c.why],
    ),
  })).filter((i) => i.lines?.length);
}

const rating = (to: string, head: string, r: FcRating | undefined, extra?: string): FcItem => ({
  to, head: r?.score ? `${head} — ${r.score} из 5` : head,
  lines: lines(['По чему видно', r?.note], ['Что мешает и как улучшить', r?.improve], ['Что ещё влияет', extra]),
});

function relation(d: Doc): FcItem[] {
  const r = d.relation ?? {};
  const items = [
    { to: 'relation-reactions', head: 'Мои реакции', lines: lines(['Что располагает', r.helpful], ['Что задевает', r.difficult]) },
    { to: 'relation-mine', head: 'Что включается у меня', tags: [...(r.mySchemaIds ?? []).map(schemaName), ...tags(r.myModeIds)] },
    rating('relation-alliance', 'Сотрудничество', r.alliance),
    rating('relation-bond', 'Связь и репарентинг', r.bond, r.other),
  ];
  // Одна оценка без слов — тоже запись: она в заголовке.
  return items.filter((i) => i.tags?.length || i.lines?.length || i.head?.includes(' из '));
}

function goals(d: Doc): FcItem[] {
  // Номер — по месту в списке, как на вкладках «Цель N».
  const items = (d.goals?.items ?? []).map((g, i) => ({
    n: i + 1,
    to: `goal-${g.id}`, head: g.title?.trim(), tags: [...(g.schemaIds ?? []).map(schemaName), ...tags(g.modeIds)],
    lines: lines(['Здоровый Взрослый сделает', g.behavior], ['Интервенции и почему', g.interventions], ['Прогресс и что мешает', g.progress]),
  })).filter((g) => g.head || g.tags.length || g.lines.length)
    .map(({ n, ...g }): FcItem => ({ ...g, head: `${n}. ${g.head || 'Без названия'}` }));
  return [...items, ...filled([{ to: 'goals', lines: lines(['Комментарий', d.goals?.comment]) }])];
}

export const caseRest = (d: Doc) => ({ modes: modes(d), cycles: cycles(d), relation: relation(d), goals: goals(d) });
