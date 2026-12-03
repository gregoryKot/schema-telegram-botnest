import { useMemo } from 'react';
import { buildConceptGraph } from '../../../../../shared/src/therapy/conceptGraph/conceptGraphModel';
import { useTr } from '../../../utils/addressForm';
import { groupModesByGroup } from '../clientModeGroups';
import { groupSchemasByDomain } from '../clientOverviewModel';
import type { ClientDetail } from '../clientSheetTypes';
import { clientConceptLinks } from '../useClientConceptGraph';
import { recordGroups } from './conceptTabModel';

/** Записи клиента для вкладки: источник и обработчики листа «Схема» (тот же путь правки — patchConcept), граф и группы. */
export function useConceptRecords(detail: ClientDetail) {
  const tr = useTr();
  const { source, handlers } = clientConceptLinks(detail);
  const graph = useMemo(() => buildConceptGraph(source, tr), [source, tr]);
  const schemas = useMemo(() => recordGroups('schema', groupSchemasByDomain(detail.activeSchemaIds), graph), [detail.activeSchemaIds, graph]);
  const modes = useMemo(() => recordGroups('mode', groupModesByGroup(detail.activeModeIds), graph), [detail.activeModeIds, graph]);
  return { source, handlers, graph, schemas, modes };
}

export type ConceptRecords = ReturnType<typeof useConceptRecords>;
