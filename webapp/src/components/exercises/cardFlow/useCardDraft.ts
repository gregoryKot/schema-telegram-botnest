// Черновик карточки схемы или режима: свой у каждой схемы и режима, переживает выход, «Сменить схему»,
// «Про режим» и перезагрузку. Хранит только правки и то, поверх чего они сделаны: иначе старый черновик
// перекрыл бы текст, исправленный на другом устройстве.
import { useState } from 'react';
import { restoreDraft, useDraftAutosave } from '../../../../../shared/src/utils/useDraftAutosave';
import type { MyCardsKind } from '../../../../../shared/src/pattern/useMyCards';

type Fields = Record<string, string>;
/** `over` — сохранённый текст, поверх которого сделана правка. */
type Edits = Record<string, { value: string; over: string }>;

const cardDraftKey = (kind: MyCardsKind, id: string) => `exercise_draft_card_${kind}_${id}`;

function editsOver(base: Fields, data: Fields): Edits {
  return Object.fromEntries(Object.keys(base).filter(k => data[k] !== base[k]).map(k => [k, { value: data[k], over: base[k] }]));
}

/** Черновик поверх сохранённого. Поле успели изменить в другом месте — остаются оба текста. */
export function applyCardDraft(base: Fields, draft: Partial<Edits> | null): Fields {
  const data = { ...base };
  for (const key of Object.keys(base)) {
    const edit = draft?.[key];
    if (typeof edit?.value !== 'string') continue;
    if (edit.over === base[key]) data[key] = edit.value;
    else if (edit.value.trim() && edit.value !== base[key]) data[key] = [base[key], edit.value].filter(Boolean).join('\n\n');
  }
  return data;
}

export function useCardDraft(kind: MyCardsKind, id: string, keys: string[], initial?: Fields) {
  // Основа — на момент открытия: после удаления карточки initial пустеет, и стёртое стало бы «правкой».
  const [start] = useState(() => {
    const base: Fields = { ...Object.fromEntries(keys.map(k => [k, ''])), ...initial };
    return { base, data: applyCardDraft(base, restoreDraft<Edits>(cardDraftKey(kind, id))) };
  });
  const [data, setData] = useState<Fields>(start.data);
  const edits = editsOver(start.base, data);
  const clearDraft = useDraftAutosave(cardDraftKey(kind, id), edits);
  return {
    data,
    setField: (key: string, value: string) => setData(d => ({ ...d, [key]: value })),
    /** Форма открылась с правками прошлого захода, и их ещё нет в карточке. */
    restored: Object.keys(editsOver(start.base, start.data)).length > 0 && Object.keys(edits).length > 0,
    clearDraft,
  };
}
