// Вопрос «Полной концептуализации» — данные, а не разметка: блоки с чтением и записью
// в документ; прогресс главы и «отвечено» считаются из блоков (fcModel.ts).
import type { ConceptModeLink } from '../../../../../shared/src/apiTypes';
import type { ConceptTextField } from '../../../../../shared/src/therapy/clientSheetHelpers';
import type { FcGoal, FullConceptDoc } from '../../../../../shared/src/therapy/fullConcept/types';
import type { FcHelpKey, FcOwnHelp } from './help/fcHelpTypes';
import type { FcMarks } from './help/fcMarks';
import type { FcAbout, FcTab } from './fcTypesNav';

export type { FcAbout, FcTab };

/** Поля вкладки «Концептуализация»: пишутся в неё, а не в этот документ (form/useFormDoc.ts). */
export type FcTabFields = Partial<Record<ConceptTextField, string>> & { schemaIds?: string[]; modeIds?: string[]; modeLinks?: ConceptModeLink[] };
export type Doc = FullConceptDoc & { tab?: FcTabFields };
export interface FcSuggestion {
  text: string;
  /** Откуда взято: показывается под цитатой. */
  from: string;
}
export interface Binding<T> {
  value: (d: Doc) => T;
  set: (d: Doc, v: T) => Doc;
}
export interface FcTextField extends Binding<string> {
  id: string;
  label: string;
  max: number;
  placeholder?: string;
  suggest?: FcSuggestion[];
  /** Типовые слова плашками под полем: это не данные клиента, источника у них нет. */
  words?: string[];
  /** Заголовок вопроса, пока открыто это поле. */
  title?: string;
}
export interface FcOption<V = string> {
  id: V;
  label: string;
}

export type FcBlock =
  /** Поля: одно открыто, остальные — строками. `folded` — подпись кнопки, за которой поле спрятано. */
  | { kind: 'texts'; fields: FcTextField[]; folded?: string }
  | (Binding<number | undefined> & {
    kind: 'scale';
    label: string;
    options: FcOption<number>[];
    /** Что значат отметки. */
    marks: FcMarks;
    unknown?: FcOption<number>;
    /** Сведения рядом со шкалой (другая шкала, не подставляются). */
    facts?: string[];
  })
  /** Стороны строками: отметка и пример под отмеченной. */
  | { kind: 'levels'; options: FcOption<number>[]; rows: { name: string; level: Binding<number | undefined>; note: FcTextField }[] }
  | { kind: 'columns'; options: FcOption[]; columns: (Binding<string[]> & { label: string })[] }
  /** Пары противоположностей: в паре выбрано не больше одного. */
  | (Binding<string[]> & { kind: 'pairs'; label: string; pairs: [FcOption, FcOption][] })
  | (Binding<string[]> & {
    kind: 'pick';
    catalog: 'schema' | 'mode';
    label: string;
    /** Кандидаты чипами; остальные — за «Все …». */
    quick: string[];
    groupIds?: string[];
    max: number;
    /** За выбором что-то записано — снять только через подтверждение. */
    written?: (d: Doc, id: string) => boolean;
    /** Высоко по тесту YSQ — точка на чипе. */
    marked?: ReadonlySet<string>;
  })
  | { kind: 'problems'; suggest: FcSuggestion[] }
  /** Нить из звеньев: раскрыто одно, заполненное — плашками. */
  | { kind: 'steps'; steps: FcStep[] }
  /** Список целей: строка на каждую, добавление и заготовки. */
  | { kind: 'goals'; items: FcGoal[]; names: (g: FcGoal) => string; add: (title: string) => { doc: (d: Doc) => Doc; to: string }; suggest: FcSuggestion[] };

export interface FcStep {
  id: string;
  label: string;
  /** Значение крупно: главное на экране. */
  lead?: boolean;
  parts: Extract<FcBlock, { kind: 'pick' | 'texts' }>[];
  /** Строка со ссылкой на другой вопрос. */
  note?: { text: string; to: string; link: string };
}

export interface FcQuestion<H = FcHelpKey> {
  id: string;
  chapter: string;
  /** Подраздел главы: сегменты прогресса и надзаголовок считаются по нему. */
  group?: string;
  title: string;
  /** Объяснение и пример: help/fcHelp.ts, help/fcExample.ts. */
  help: H;
  /** Про какую схему или режим вопрос — кнопка «В справочнике». */
  about?: FcAbout;
  /** Соседние вопросы плашками над заголовком. */
  tabs?: FcTab[];
  /** «Удалить …» внизу вопроса; записанное — через подтверждение. */
  remove?: { label: string; title: string; written: boolean; run: (d: Doc) => Doc; to: string };
  blocks: FcBlock[];
}
/** Вопрос любого из двух экранов: объяснение по ключу или своё. */
export type AnyQuestion = FcQuestion<FcHelpKey | FcOwnHelp>;
