// Вопрос «Полной концептуализации» — данные, а не разметка: блоки с чтением и записью
// в документ; прогресс главы и «отвечено» считаются из блоков (fcModel.ts).
import type { FcChapterKey, FullConceptDoc } from '../../../../../shared/src/therapy/fullConcept/types';

export type Doc = FullConceptDoc;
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
    ends?: [string, string];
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
  | { kind: 'problems'; suggest: FcSuggestion[] };

export interface FcAbout {
  kind: 'schema' | 'mode';
  id: string;
}

export interface FcQuestion {
  id: string;
  chapter: FcChapterKey;
  /** Подраздел главы: сегменты прогресса и надзаголовок считаются по нему. */
  group?: string;
  title: string;
  hint?: string;
  /** Про какую схему или режим вопрос — кнопка «В справочнике». */
  about?: FcAbout;
  /** Соседние вопросы плашками над заголовком. */
  tabs?: { to: string; label: string; current: boolean }[];
  blocks: FcBlock[];
}
