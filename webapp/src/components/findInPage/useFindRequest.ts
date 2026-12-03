import { useCallback, useEffect, useState } from 'react';
import { onFindRequest, type FindRequest } from './findRequest';
import { expandFolds, newTarget, pageRanges } from './pageRanges';

export interface FoundOnPage { id: number; query: string; root: Element; ranges: Range[] }

/** Сколько ждать лист: чанк справочника и текст статьи грузятся по сети. */
export const FIND_WAIT_MS = 8000;
const STEP_MS = 150;

/**
 * Ждёт лист, открытый после запроса, и совпадения в нём (текст может прийти позже скелетона).
 * В листе пусто — раскрывает свёрнутые разделы один раз и ищет снова. Новый запрос отменяет прежний.
 */
export function useFindRequest(): [FoundOnPage | null, () => void] {
  const [found, setFound] = useState<FoundOnPage | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const stop = onFindRequest((request: FindRequest) => {
      clearInterval(timer);
      setFound(null);
      let expanded = false;
      timer = setInterval(() => {
        const root = newTarget(request.before);
        const ranges = root ? pageRanges(root, request.query) : [];
        if (root && ranges.length > 0) {
          clearInterval(timer);
          setFound({ id: request.at, query: request.query, root, ranges });
        } else if (root && !expanded) {
          expanded = expandFolds(root);
        } else if (Date.now() - request.at > FIND_WAIT_MS) {
          clearInterval(timer);
        }
      }, STEP_MS);
    });
    return () => { stop(); clearInterval(timer); };
  }, []);
  const close = useCallback(() => setFound(null), []);
  return [found, close];
}
