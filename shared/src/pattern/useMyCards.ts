// Заполненные карточки-заметки для вкладок «Схемы»/«Режимы» раздела «Паттерны». Пустые
// заметки в список не попадают — никаких выдуманных карточек на чистом аккаунте.
import { useCallback, useState } from 'react';
import { useAsyncData } from '../hooks/useAsyncData';
import { schemaMeta, modeMeta, type PatternMeta } from './patternMeta';
import type { UserSchemaNote, UserModeNote } from '../notes/types';
import {
  noteCardFields,
  SCHEMA_NOTE_FIELD_ORDER,
  MODE_NOTE_FIELD_ORDER,
  type NoteFieldKey,
  type NoteFieldSource,
  type NoteCardField,
} from '../share/cards/noteCard';
import { noteValues } from '../notes/useSavedNoteValues';

export type MyCardsKind = 'schema' | 'mode';

/** Срез api площадки, нужный списку карточек (инъекция). Ссылки обязаны быть стабильными. */
export interface PatternNotesApi {
  getSchemaNotes: () => Promise<UserSchemaNote[]>;
  getModeNotes: () => Promise<UserModeNote[]>;
}

export interface MyCardItem {
  id: string;
  name: string;
  subtitle?: string;
  color: string;
  /** Текст первого заполненного поля — выжимка для строки списка. */
  excerpt: string;
  /** Все заполненные поля, уже готовые для drawNoteCard. */
  cardFields: NoteCardField[];
  /** Сырые значения заполненных полей по ключам вопросов — чтобы «Дополнить»
   *  открывало опросник с уже написанным, а не с пустыми полями (иначе
   *  сохранение затёрло бы карточку пустыми строками). */
  values: Record<string, string>;
}

function toItem(
  id: string,
  note: NoteFieldSource,
  order: NoteFieldKey[],
  meta: PatternMeta | null,
): MyCardItem | null {
  if (!meta) return null;
  const cardFields = noteCardFields(order, note);
  if (cardFields.length === 0) return null;
  const values = noteValues(note, order);
  return { id, ...meta, excerpt: cardFields[0].text, cardFields, values };
}

function loadItems(
  kind: MyCardsKind,
  api: PatternNotesApi,
): Promise<(MyCardItem | null)[]> {
  if (kind === 'schema')
    return api
      .getSchemaNotes()
      .then((notes) =>
        notes.map((n) =>
          toItem(
            n.schemaId,
            n,
            SCHEMA_NOTE_FIELD_ORDER,
            schemaMeta(n.schemaId),
          ),
        ),
      );
  return api
    .getModeNotes()
    .then((notes) =>
      notes.map((n) =>
        toItem(n.modeId, n, MODE_NOTE_FIELD_ORDER, modeMeta(n.modeId)),
      ),
    );
}

export function useMyCards(kind: MyCardsKind, api: PatternNotesApi) {
  // Счётчик перезагрузок: карточка правится в отдельном листе, список обязан
  // перечитаться без ухода с вкладки («сохранил → нашёл»).
  const [reloadKey, setReloadKey] = useState(0);
  const key = `${kind}:${reloadKey}`;

  // Сбой ≠ «карточек нет»: без failed экран звал «Заполнить карточку» поверх
  // незагруженной — новое легло бы поверх сохранённого (b15, принцип 8).
  const load = useCallback(
    () =>
      loadItems(kind, api).then(
        (built) => ({
          key,
          items: built.filter((it): it is MyCardItem => it !== null),
          failed: false,
        }),
        () => ({ key, items: [] as MyCardItem[], failed: true }),
      ),
    [kind, key, api],
  );
  const { data } = useAsyncData<{
    key: string;
    items: MyCardItem[];
    failed: boolean;
  } | null>(load, null);

  return {
    loading: data?.key !== key,
    failed: data?.failed ?? false,
    items: data?.items ?? [],
    reload: () => setReloadKey((k) => k + 1),
  };
}
