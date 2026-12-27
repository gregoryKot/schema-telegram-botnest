import { useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CASE_ROW_END } from '../clientTabModel';

const noSubscribe = () => () => {};
const findSlot = () => document.getElementById(CASE_ROW_END); // React перечитывает после коммита — шапка уже в DOM

/** Над пустым бланком строки нет: «⋯» уходит в ряд подвкладок — блок не съезжает, «Главное» и «Схема» доступны. */
export function ConceptHeadRow({ bare, actions, children }: { bare: boolean; actions: ReactNode; children: ReactNode }) {
  const slot = useSyncExternalStore(noSubscribe, findSlot);
  if (!bare) return children;
  return slot ? createPortal(actions, slot) : actions;
}
