import { readLocal, removeLocal, writeLocal } from '../../../../../shared/src/utils/safeLocalStorage';
import { useSyncExternalStore } from 'react';

// Метки книг в тексте справочника («Кембридж, гл. 8» в конце абзаца) по умолчанию скрыты: читать мешают, нужны
// для сверки. Включаются тумблером в «Источниках» листа — на этом устройстве, сразу на всех открытых листах.
// Модуль — единственный писатель ключа (scripts/local-cache-baseline.json, kind local).
export const GUIDE_CITES_KEY = 'guide_cites_shown';

const listeners = new Set<() => void>();

function read(): boolean {
  return readLocal(GUIDE_CITES_KEY) === '1';
}

export function setGuideCites(on: boolean): void {
  if (on) writeLocal(GUIDE_CITES_KEY, '1');
  else removeLocal(GUIDE_CITES_KEY);
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void): () => void {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}

/** Показывать ли метки книг в тексте листов. */
export function useGuideCites(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}
