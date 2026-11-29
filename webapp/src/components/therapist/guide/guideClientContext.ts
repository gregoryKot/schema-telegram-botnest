import { createContext, useContext } from 'react';
import type { GuideMarkClient } from './marks/useClientGuideMarks';

/** Режимы и схемы клиента из концептуализации: по ним листы справочника помечают «у клиента». */
export interface GuideConceptIds { modeIds: readonly string[]; schemaIds: readonly string[] }

/** Справочник открыт для клиента (из карточки): кто он и что у него в концептуализации. Нет клиента — null. */
export interface GuideClientContextValue extends GuideConceptIds {
  client: GuideMarkClient;
  /** Контекст выбран в разделе «Справочник» — из него можно выйти (в карточке клиента выхода нет). */
  onLeave?: () => void;
}

export const GuideClientContext = createContext<GuideClientContextValue | null>(null);

export const useGuideClient = () => useContext(GuideClientContext);

export const hasMode = (ctx: GuideClientContextValue | null, id: string) => !!ctx && ctx.modeIds.includes(id);
export const hasSchema = (ctx: GuideClientContextValue | null, id: string) => !!ctx && ctx.schemaIds.includes(id);
/** Запись режима или схемы есть у клиента; другие виды — нет. */
export const hasEntry = (ctx: GuideClientContextValue | null, kind: string, id: string) =>
  kind === 'mode' ? hasMode(ctx, id) : kind === 'schema' ? hasSchema(ctx, id) : false;
