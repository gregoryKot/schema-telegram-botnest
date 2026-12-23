import { useCallback, useMemo, useState } from 'react';
import { idle, useAsyncData } from '../../../../hooks/useAsyncData';
import { api, type UserId } from '../../../../api';
import type { TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import { buildPathTemplates } from '../../../../../../shared/src/therapy/path/templates';
import { useTr } from '../../../../utils/addressForm';
import { suggestPhaseId } from './pathView';

type Loaded = { clientId: string; path: TherapyPath };

/**
 * Выбор фазы для «В план»: путь единственного выбранного клиента грузится тихо (без пути или при сбое
 * поля выбора нет), предвыбрана типичная фаза адреса; руками выбранное не перетирается.
 */
export function usePhasePick(clientId: string | null, sourceAddress: string) {
  const tr = useTr();
  // Выбор привязан к клиенту: при смене клиента он сбрасывается без setState в эффекте.
  const [pick, setPick] = useState<{ clientId: string | null; phaseId: number | null } | null>(null);
  const chosen = pick && pick.clientId === clientId ? pick.phaseId : undefined;
  const setChosen = (phaseId: number | null) => setPick({ clientId, phaseId });
  const fetchPath = useCallback(async () => {
    if (clientId == null) return idle<Loaded>();
    const { path } = await api.getTherapyPath(clientId as UserId);
    return path ? { clientId, path } : idle<Loaded>();
  }, [clientId]);
  const { data: loaded } = useAsyncData<Loaded | null>(fetchPath, null);
  const path = loaded && loaded.clientId === clientId ? loaded.path : null;
  const templates = useMemo(() => buildPathTemplates(tr), [tr]);
  // Веса этапов по связям записи — отдельным чанком: листы пути не едут в чанк справочника.
  // Чанк не загрузился — подсказка по текущей фазе, как без связей.
  const fetchLinked = useCallback(async () => {
    const { guidePhaseWeights } = await import('../../../../../../shared/src/therapy/path/phaseLinks');
    return { address: sourceAddress, weights: guidePhaseWeights(sourceAddress, tr) };
  }, [sourceAddress, tr]);
  const { data: linked } = useAsyncData<{ address: string; weights: Map<string, number> } | null>(fetchLinked, null);
  const weights = linked?.address === sourceAddress ? linked.weights : undefined;
  const suggested = useMemo(
    () => (path ? suggestPhaseId(path, templates.find((t) => t.id === path.templateId) ?? null, sourceAddress, weights) : null),
    [path, templates, sourceAddress, weights],
  );
  const phases = path ? [...path.phases].sort((a, b) => a.position - b.position) : [];
  return { phases, phaseId: path ? (chosen === undefined ? suggested : chosen) : null, setPhaseId: setChosen };
}
