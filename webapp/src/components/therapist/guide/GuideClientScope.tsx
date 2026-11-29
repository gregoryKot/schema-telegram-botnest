import { useMemo, type ReactNode } from 'react';
import type { ClientDetail } from '../clientSheetTypes';
import { GuideClientContext } from './guideClientContext';
import { guideMarkClient, type GuideMarkClient } from './marks/useClientGuideMarks';

/** Делает справочник «для клиента» под собой: листы показывают плашку «Для клиента», строки режимов и схем клиента — метку. */
export function GuideClientScope({ client, modeIds, schemaIds, onLeave, children }: {
  client: GuideMarkClient | undefined; modeIds: readonly string[]; schemaIds: readonly string[]; onLeave?: () => void; children: ReactNode;
}) {
  const value = useMemo(() => (client ? { client, modeIds, schemaIds, onLeave } : null), [client, modeIds, schemaIds, onLeave]);
  return <GuideClientContext.Provider value={value}>{children}</GuideClientContext.Provider>;
}

/** То же для вкладки карточки: клиент и его режимы и схемы из ClientDetail. */
export function DetailGuideScope({ detail, children }: { detail: ClientDetail; children: ReactNode }) {
  const { selectedClient, activeModeIds, activeSchemaIds } = detail;
  const client = useMemo(() => guideMarkClient(selectedClient), [selectedClient]);
  return <GuideClientScope client={client} modeIds={activeModeIds} schemaIds={activeSchemaIds}>{children}</GuideClientScope>;
}
