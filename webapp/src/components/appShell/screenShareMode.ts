import { readLocal, removeLocal, writeLocal } from '../../../../shared/src/utils/safeLocalStorage';
import { useSyncExternalStore } from 'react';

// Режим «Показ экрана» в кабинете терапевта: пока он включён, сайдбар и «Перейти к…»
// не показывают имена клиентов — терапевт делится экраном с клиентом на сессии, и тот
// не должен видеть, кто ещё ходит к этому терапевту. Удобство устройства (показывают
// экран с конкретного компьютера), на сервер не уходит. Модуль — единственный писатель
// ключа (scripts/local-cache-baseline.json, kind local); остальные зовут setScreenShare.
// Соседние вкладки узнают о переключении из события storage.

export const SCREEN_SHARE_KEY = 'cabinet_screen_share';

const listeners = new Set<() => void>();

export function readScreenShare(): boolean {
  return readLocal(SCREEN_SHARE_KEY) === '1';
}

export function setScreenShare(on: boolean): void {
  if (on) writeLocal(SCREEN_SHARE_KEY, '1');
  else removeLocal(SCREEN_SHARE_KEY);
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void): () => void {
  listeners.add(notify);
  const onStorage = (e: StorageEvent) => { if (e.key === SCREEN_SHARE_KEY || e.key === null) notify(); };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(notify);
    window.removeEventListener('storage', onStorage);
  };
}

/** Включён ли «Показ экрана» на этом устройстве; меняется сразу во всех местах и вкладках. */
export function useScreenShare(): boolean {
  return useSyncExternalStore(subscribe, readScreenShare, () => false);
}

const CABINET_SHARED_PAGES = ['/cabinet/guide']; // общий контент: справочник без «У клиентов»

/** Можно ли показать экран при включённом показе: только карточка открытого клиента и справочник. */
export function screenShareAllows(pathname: string, therapistMode: boolean, openClientRef: string | null): boolean {
  if (!therapistMode) return false; // свой дневник, профиль, практики терапевта
  if (CABINET_SHARED_PAGES.includes(pathname)) return true;
  return pathname.startsWith('/cabinet/') && pathname !== '/cabinet/today' && !!openClientRef;
}
