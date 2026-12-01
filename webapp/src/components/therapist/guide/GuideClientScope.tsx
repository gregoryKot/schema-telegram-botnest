import { useMemo, type ReactNode } from 'react';
import type { ClientDetail } from '../clientSheetTypes';
import { GuideClientContext, type GuideClientContextValue } from './guideClientContext';
import { useDetailGuideClient } from './useDetailConceptAdd';
import type { GuideMarkClient } from './marks/useClientGuideMarks';

const NONE: readonly string[] = [];

/** Делает справочник «для клиента» под собой: листы показывают плашку «Для клиента», строки режимов, схем и запросов клиента — метку. */
export function GuideClientScope({ client, modeIds, schemaIds, concernIds = NONE, onLeave, onAdd, onRemove, children }: {
  client: GuideMarkClient | undefined; modeIds: readonly string[]; schemaIds: readonly string[]; concernIds?: readonly string[]; onLeave?: () => void;
  onAdd?: GuideClientContextValue['onAdd']; onRemove?: GuideClientContextValue['onRemove']; children: ReactNode;
}) {
  const value = useMemo(() => (client ? { client, modeIds, schemaIds, concernIds, onLeave, onAdd, onRemove } : null), [client, modeIds, schemaIds, concernIds, onLeave, onAdd, onRemove]);
  return <GuideClientContext.Provider value={value}>{children}</GuideClientContext.Provider>;
}

/** То же для вкладки карточки: клиент и его режимы, схемы и запросы из ClientDetail; «Добавить» и «Убрать» меняют концептуализацию и сразу вкладку. */
export function DetailGuideScope({ detail, children }: { detail: ClientDetail; children: ReactNode }) {
  const { client, onAdd, onRemove } = useDetailGuideClient(detail);
  return (
    <GuideClientScope client={client} modeIds={detail.activeModeIds} schemaIds={detail.activeSchemaIds} concernIds={detail.activeConcernIds} onAdd={onAdd} onRemove={onRemove}>
      {children}
    </GuideClientScope>
  );
}
