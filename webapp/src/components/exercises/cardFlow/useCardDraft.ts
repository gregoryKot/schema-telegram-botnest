// Черновик карточки схемы или режима: свой у каждой схемы и режима, переживает выход, «Сменить схему»,
// «Про режим» и перезагрузку. Хранит только правки поверх сохранённого — иначе старый черновик
// перекрыл бы поля, исправленные на другом устройстве.
import { useState } from 'react';
import { restoreDraft, useDraftAutosave } from '../../../../../shared/src/utils/useDraftAutosave';
import type { MyCardsKind } from '../../../../../shared/src/pattern/useMyCards';

type Fields = Record<string, string>;

const cardDraftKey = (kind: MyCardsKind, id: string) => `exercise_draft_card_${kind}_${id}`;

/** Поля формы, отличающиеся от сохранённой карточки. */
function editsOver(base: Fields, data: Partial<Fields>): Fields {
  const edits: Fields = {};
  for (const key of Object.keys(base)) {
    const value = data[key];
    if (typeof value === 'string' && value !== base[key]) edits[key] = value;
  }
  return edits;
}

export function useCardDraft(kind: MyCardsKind, id: string, keys: string[], initial?: Fields) {
  // Основа — на момент открытия: после удаления карточки initial пустеет, и стёртое стало бы «правкой».
  const [start] = useState(() => {
    const base: Fields = { ...Object.fromEntries(keys.map(k => [k, ''])), ...initial };
    return { base, draft: editsOver(base, restoreDraft<Fields>(cardDraftKey(kind, id)) ?? {}) };
  });
  const [data, setData] = useState<Fields>({ ...start.base, ...start.draft });
  const edits = editsOver(start.base, data);
  const clearDraft = useDraftAutosave(cardDraftKey(kind, id), edits);
  return {
    data,
    setField: (key: string, value: string) => setData(d => ({ ...d, [key]: value })),
    /** Форма открылась с текстом прошлого захода, и он ещё не в карточке. */
    restored: Object.keys(start.draft).length > 0 && Object.keys(edits).length > 0,
    clearDraft,
  };
}
