// Подписки экранов на локальное состояние YSQ (пишет их ysqProgressStore).
import { readLocal } from '../utils/safeLocalStorage';
import { useEffect, useReducer } from 'react';
import { YSQ_PROGRESS_KEY, YSQ_RESULT_KEY } from './ysqStorageKeys';
import { YSQ_PROGRESS_EVENT, YSQ_RESULT_EVENT } from './ysqProgressStore';

/** Подписка экрана на изменения прогресса: число ответов или null. */
export function useYsqProgressListener(
  onChange: (answered: number | null) => void,
): void {
  useEffect(() => {
    const h = (e: Event) => onChange((e as CustomEvent<number | null>).detail);
    window.addEventListener(YSQ_PROGRESS_EVENT, h);
    return () => window.removeEventListener(YSQ_PROGRESS_EVENT, h);
  }, [onChange]);
}

/** Счётчик сохранений итога: зависимость эффекта, который грузит профиль. */
export function useYsqResultVersion(): number {
  const [version, bump] = useReducer((v: number) => v + 1, 0);
  useEffect(() => {
    window.addEventListener(YSQ_RESULT_EVENT, bump);
    return () => window.removeEventListener(YSQ_RESULT_EVENT, bump);
  }, []);
  return version;
}

/** Есть ли на устройстве итог и незаконченный тест — живое, без перезагрузки. */
export function useYsqLocalState(): {
  hasResult: boolean;
  hasProgress: boolean;
} {
  const [, rerender] = useReducer((v: number) => v + 1, 0);
  useYsqProgressListener(rerender);
  return {
    hasResult: !!readLocal(YSQ_RESULT_KEY),
    hasProgress: !!readLocal(YSQ_PROGRESS_KEY),
  };
}
