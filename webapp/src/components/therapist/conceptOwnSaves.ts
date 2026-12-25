import type { UserId } from '../../api';

export interface OwnSave {
  /** Прошлое сохранение этого клиента осталось без ответа: сервер мог его записать и сдвинуть версию. */
  afterUnanswered: boolean;
  /** Следом ушло более новое сохранение того же клиента — это уже ничего не должно дописывать. */
  superseded: () => boolean;
  /** Сервер ответил (записал или отказал): версия известна. */
  answered: () => void;
}

/**
 * Свои сохранения вкладки по клиентам. Признак — «без ответа», а не «в пути»: уходя, браузер обрывает
 * запрос ДО `pagehide`, и записанное сервером сохранение к досылке уже «упало по сети».
 */
export function createOwnSaves() {
  let count = 0;
  const latest = new Map<string, number>();
  const unanswered = new Set<string>();
  return {
    start(clientId: UserId): OwnSave {
      const key = String(clientId);
      const n = ++count;
      const afterUnanswered = unanswered.has(key);
      unanswered.add(key);
      latest.set(key, n);
      const superseded = () => latest.get(key) !== n;
      return { afterUnanswered, superseded, answered: () => { if (!superseded()) unanswered.delete(key); } };
    },
  };
}

/** Отказ с ответом приложения; без статуса (сеть, таймаут) и 5xx запись могла пройти. */
export function isAnswer(error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === 'number' && status < 500;
}
