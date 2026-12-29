// Вопросы глав 1–3: клиент и запрос, схемы, режимы. Предложения — из карточки и «Полной», ничего не копируется само.
import { CONCEPT_FIELD_TEXT_MAX, CONCEPT_MODE_TEXT_MAX } from '../../../../../../shared/src/limits/textLimits';
import { FC_LONG, FC_MID, FC_SHORT } from '../../../../../../shared/src/therapy/fullConcept/model';
import type { ConceptTextField } from '../../../../../../shared/src/therapy/clientSheetHelpers';
import type { FcPerson, FcWork } from '../../../../../../shared/src/therapy/fullConcept/types';
import { modeName } from '../fcCaseBase';
import { chapterText } from '../fcDoc';
import { FROM_CARD, FROM_CONCEPT, suggestions, type FcSources } from '../fcSources';
import type { AnyQuestion, Doc, FcSuggestion, FcTextField } from '../fcTypes';
import { candidates, CHILD_COMMON, COPING_COMMON, COPING_GROUPS, CRITICS } from '../questionsModeLists';
import { NEED_NAMES } from '../questionsRoots';
import { FORM_HELP as H } from './formHelp';
import { tabModes, tabModeText, tabSchemas, tabText } from './formTab';

export const FROM_FULL = 'из полной концептуализации';
const NO_LIMIT = 40; // выбор тот же, что во вкладке: своего предела у неё нет

export const textBlock = (...fields: FcTextField[]): AnyQuestion['blocks'][number] => ({ kind: 'texts', fields });
const personField = (id: keyof FcPerson & string, label: string, max: number, suggest?: FcSuggestion[]): FcTextField =>
  ({ id: `f-${id}`, label, max, suggest, ...chapterText('person', id) });
export const workField = (id: keyof FcWork, label: string, max: number, suggest?: FcSuggestion[]): FcTextField =>
  ({ id: `f-${id}`, label, max, suggest, ...chapterText('work', id) });
export const tabField = (id: ConceptTextField, label: string, extra: Partial<FcTextField> = {}): FcTextField =>
  ({ id: `f-${id}`, label, max: CONCEPT_FIELD_TEXT_MAX, ...tabText(id), ...extra });

export const FORM_CHILD = tabModes(['child']);
export const FORM_COPING = tabModes(COPING_GROUPS);
export const FORM_CRITIC = tabModes(['critic']);

function requestQuestions(s: FcSources, concerns: string): AnyQuestion[] {
  const chapter = 'f-request';
  return [
    { id: 'f-who', chapter, help: H.who, title: 'Кто этот клиент?', blocks: [textBlock(personField('age', 'Возраст', FC_SHORT), personField('features', 'Пол и особенности', FC_MID))] },
    { id: 'f-complaint', chapter, help: H.complaint, title: 'На что жалуется клиент?', blocks: [textBlock(
      personField('reasonFirst', 'Словами клиента', FC_LONG, suggestions([s.memo, 'из «О клиенте»'], [concerns, 'из отмеченных запросов'])),
    )] },
    { id: 'f-ask', chapter, help: H.request, title: 'О чём запрос?', blocks: [textBlock(tabField('currentProblems', 'Запрос'))] },
    { id: 'f-problem', chapter, help: H.problem, title: 'В чём, похоже, проблема?', blocks: [textBlock(workField('problem', 'Гипотеза', FC_LONG))] },
  ];
}

function schemaQuestions(s: FcSources, doc: Doc): AnyQuestion[] {
  const chapter = 'f-schemas';
  const main = (doc.schemas?.main ?? []).map((m) => m.schemaId);
  const origins = s.schemaLinks.map((l): [string, string] => [l.origin, `${FROM_CONCEPT} · опыт схемы`]);
  return [
    { id: 'f-schemas', chapter, help: H.schemas, title: 'Какие схемы за этим стоят?', blocks: [{
      kind: 'pick', catalog: 'schema', label: 'Схемы', max: NO_LIMIT, ...tabSchemas,
      quick: [...new Set([...main, ...s.ysqTop, ...s.schemaIds])].slice(0, 12), marked: new Set(s.ysqTop),
    }] },
    { id: 'f-memories', chapter, help: H.memories, title: 'Какие воспоминания с ними связаны?', blocks: [textBlock(
      tabField('earlyExperience', 'Ранний опыт', { suggest: suggestions(...origins, [doc.roots?.childhood, FROM_FULL]) }),
    )] },
  ];
}

const modeText = (id: string, key: 'manifest' | 'origin', label: string, suggest: FcSuggestion[]): FcTextField =>
  ({ id: `f-${key}-${id}`, label, max: CONCEPT_MODE_TEXT_MAX, suggest, ...tabModeText(id, key) });

function modeQuestions(s: FcSources, doc: Doc): AnyQuestion[] {
  const chapter = 'f-modes';
  const note = (id: string) => s.modeNotes.find((n) => n.modeId === id);
  const pick = (label: string, groupIds: string[], common: string[], value: typeof FORM_CHILD): AnyQuestion['blocks'][number] =>
    ({ kind: 'pick', catalog: 'mode', label, groupIds, max: NO_LIMIT, quick: candidates(s, groupIds, common), ...value });
  return [
    { id: 'f-children', chapter, help: H.children, title: 'Какие детские режимы видны?', blocks: [pick('Детские режимы', ['child'], CHILD_COMMON, FORM_CHILD)] },
    ...FORM_CHILD.value(doc).map((id): AnyQuestion => ({
      id: `f-child-${id}`, chapter, help: H.child, title: `Как проявляется ${modeName(id)}?`, about: { kind: 'mode', id },
      blocks: [textBlock(modeText(id, 'manifest', 'На сессии и в жизни', suggestions(
        [doc.modes?.child?.find((c) => c.modeId === id)?.experience, FROM_FULL], [note(id)?.feelings, FROM_CARD], [note(id)?.triggers, FROM_CARD],
      )))],
    })),
    { id: 'f-needs', chapter, help: H.needs, title: 'Каких потребностей это касается?', blocks: [textBlock(tabField('unmetNeeds', 'Потребности', { words: Object.values(NEED_NAMES) }))] },
    { id: 'f-copings', chapter, help: H.copings, title: 'Какие копинги включаются?', blocks: [
      pick('Копинговые режимы', COPING_GROUPS, COPING_COMMON, FORM_COPING),
      textBlock(tabField('copingStyles', 'Как это видно на сессии и в жизни', {
        suggest: suggestions(...(doc.modes?.copings ?? []).map((c): [string | undefined, string] => [c.behavior, `${FROM_FULL} · ${modeName(c.modeId)}`])),
      })),
    ] },
    { id: 'f-critics', chapter, help: H.critics, title: 'Какие Критики звучат?', blocks: [pick('Критикующие режимы', ['critic'], CRITICS, FORM_CRITIC)] },
    ...FORM_CRITIC.value(doc).map((id): AnyQuestion => ({
      id: `f-critic-${id}`, chapter, help: H.critic, title: `Что говорит ${modeName(id)}?`, about: { kind: 'mode', id },
      blocks: [textBlock(
        modeText(id, 'manifest', 'Его словами', suggestions([doc.modes?.critics?.find((c) => c.modeId === id)?.message, FROM_FULL], [note(id)?.thoughts, FROM_CARD])),
        modeText(id, 'origin', 'Откуда этот голос', []),
      )],
    })),
  ];
}

export const caseQuestions = (s: FcSources, doc: Doc, concerns: string): AnyQuestion[] =>
  [...requestQuestions(s, concerns), ...schemaQuestions(s, doc), ...modeQuestions(s, doc)];
