import { useCallback, useMemo } from 'react';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import type { Tr } from '../../../../shared/src/needs/types';
import { buildTaskCatalog } from '../../../../shared/src/tasks/catalog/taskCatalog';
import { loadGuide, type Guide } from '../../../../shared/src/therapy/conceptGraph/guideLoader';
import { buildReference } from '../../sections/guide/guideReferenceModel';
import { buildReferenceBody } from '../../sections/guide/guideReferenceBody';
import type { PaletteGuide } from './paletteRows';

// Тексты «Справочника» и каталог заданий для общего поиска: тот же ленивый чанк, что у справочника (guideLoader),
// и только в кабинете терапевта — клиенту чанк не грузится. Грузится или не загрузился — null: групп нет.
export function usePaletteGuide(enabled: boolean, tr: Tr): PaletteGuide | null {
  const fetcher = useCallback(async () => (enabled ? loadGuide() : idle<Guide>()), [enabled]);
  const { data: texts } = useAsyncData<Guide | null>(fetcher, null);
  return useMemo(
    () => (enabled && texts ? { ref: buildReference(texts, tr), body: buildReferenceBody(texts, tr), tasks: buildTaskCatalog(texts, tr) } : null),
    [enabled, texts, tr],
  );
}
