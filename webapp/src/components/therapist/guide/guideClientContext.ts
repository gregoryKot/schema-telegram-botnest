import { createContext, useContext } from 'react';
import type { GuideEntryKind } from './guideClientsPick';
import type { GuideMarkClient } from './marks/useClientGuideMarks';

/** Режимы, схемы и запросы клиента из концептуализации: по ним листы справочника помечают «у клиента». */
export interface GuideConceptIds { modeIds: readonly string[]; schemaIds: readonly string[]; concernIds: readonly string[] }

/** Справочник открыт для клиента (из карточки): кто он и что у него в концептуализации. Нет клиента — null. */
export interface GuideClientContextValue extends GuideConceptIds {
  client: GuideMarkClient;
  /** Контекст выбран в разделе «Справочник» — из него можно выйти (в карточке клиента выхода нет). */
  onLeave?: () => void;
  /** Дописать запись листа в концептуализацию этого клиента; есть у контекста «Справочника» и у карточки клиента (DetailGuideScope). */
  onAdd?: (kind: GuideEntryKind, id: string) => Promise<void>;
  /** Убрать запись листа из концептуализации — там же, где добавили (те же два места). */
  onRemove?: (kind: GuideEntryKind, id: string) => Promise<void>;
}

export const GuideClientContext = createContext<GuideClientContextValue | null>(null);

export const useGuideClient = () => useContext(GuideClientContext);

export const hasMode = (ctx: GuideClientContextValue | null, id: string) => !!ctx && ctx.modeIds.includes(id);
export const hasSchema = (ctx: GuideClientContextValue | null, id: string) => !!ctx && ctx.schemaIds.includes(id);
export const hasConcern = (ctx: GuideClientContextValue | null, id: string) => !!ctx && ctx.concernIds.includes(id);
/** Запись режима, схемы или запроса есть у клиента; другие виды — нет. */
export const hasEntry = (ctx: GuideClientContextValue | null, kind: string, id: string) =>
  kind === 'mode' ? hasMode(ctx, id) : kind === 'schema' ? hasSchema(ctx, id) : kind === 'concern' ? hasConcern(ctx, id) : false;
