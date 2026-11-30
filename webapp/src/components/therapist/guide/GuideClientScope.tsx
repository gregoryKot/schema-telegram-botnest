import { useMemo, type ReactNode } from 'react';
import type { ClientDetail } from '../clientSheetTypes';
import { GuideClientContext, type GuideClientContextValue } from './guideClientContext';
import { guideMarkClient, type GuideMarkClient } from './marks/useClientGuideMarks';

const NONE: readonly string[] = [];

/** Делает справочник «для клиента» под собой: листы показывают плашку «Для клиента», строки режимов, схем и запросов клиента — метку. */
export function GuideClientScope({ client, modeIds, schemaIds, concernIds = NONE, onLeave, onAdd, children }: {
  client: GuideMarkClient | undefined; modeIds: readonly string[]; schemaIds: readonly string[]; concernIds?: readonly string[]; onLeave?: () => void; onAdd?: GuideClientContextValue['onAdd']; children: ReactNode;
}) {
  const value = useMemo(() => (client ? { client, modeIds, schemaIds, concernIds, onLeave, onAdd } : null), [client, modeIds, schemaIds, concernIds, onLeave, onAdd]);
  return <GuideClientContext.Provider value={value}>{children}</GuideClientContext.Provider>;
}

/** То же для вкладки карточки: клиент и его режимы и схемы из ClientDetail. */
export function DetailGuideScope({ detail, children }: { detail: ClientDetail; children: ReactNode }) {
  const { selectedClient, activeModeIds, activeSchemaIds, activeConcernIds } = detail;
  const client = useMemo(() => guideMarkClient(selectedClient), [selectedClient]);
  return <GuideClientScope client={client} modeIds={activeModeIds} schemaIds={activeSchemaIds} concernIds={activeConcernIds}>{children}</GuideClientScope>;
}
