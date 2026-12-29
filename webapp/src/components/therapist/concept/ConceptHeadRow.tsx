import { useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { CASE_ROW_END } from '../clientTabModel';

const noSubscribe = () => () => {};
const findSlot = () => document.getElementById(CASE_ROW_END); // React перечитывает после коммита — шапка уже в DOM
/** «⋯» всегда в ряду подвкладок (пустой и заполненный бланк одинаково); без ряда — в строке статуса. */
export function ConceptHeadRow({ bare, actions, children }: { bare: boolean; actions: ReactNode; children: (inline: ReactNode) => ReactNode }) {
  const slot = useSyncExternalStore(noSubscribe, findSlot);
  return <>{slot && createPortal(actions, slot)}{bare ? !slot && actions : children(slot ? null : actions)}</>;
}
