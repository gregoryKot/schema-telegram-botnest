import { useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CASE_ROW_END } from '../clientTabModel';

const noSubscribe = () => () => {};
const findSlot = () => document.getElementById(CASE_ROW_END); // React перечитывает после коммита — шапка уже в DOM

/** Над пустым бланком строки нет: «⋯», когда в нём есть что открыть, уходит в ряд подвкладок — блок не съезжает. */
export function ConceptHeadRow({ bare, menu, actions, children }: { bare: boolean; menu: boolean; actions: ReactNode; children: ReactNode }) {
  const slot = useSyncExternalStore(noSubscribe, findSlot);
  if (!bare) return children;
  if (!menu) return null;
  return slot ? createPortal(actions, slot) : actions;
}
