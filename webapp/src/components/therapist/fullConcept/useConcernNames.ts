// Отмеченные запросы клиента словами — предложение к «С чем обращение».
import { useMemo } from 'react';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import { useTr } from '../../../utils/addressForm';
import type { ClientDetail } from '../clientSheetTypes';

export function useConcernNames(detail: ClientDetail): string {
  const tr = useTr();
  const guide = useGuide();
  return useMemo(() => {
    const names = new Map(guide?.buildConcernGuides(tr).map((c) => [c.id, c.name]));
    return detail.activeConcernIds.flatMap((id) => names.get(id) ?? []).join(', ');
  }, [guide, tr, detail.activeConcernIds]);
}
