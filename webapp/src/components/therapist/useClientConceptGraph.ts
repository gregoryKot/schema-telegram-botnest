import { useCallback, useRef, type RefObject } from 'react';
import { api } from '../../api';
import { conceptGraphHandlers } from '../../../../shared/src/therapy/conceptGraph/conceptGraphHandlers';
import { conceptGraphSource } from '../../../../shared/src/therapy/conceptGraph/conceptGraphSource';
import { CONCEPT_GRAPH_OPEN_EVENT } from '../../../../shared/src/share/analytics';
import type { ClientDetail } from './clientSheetTypes';
import { useConceptGraphImage } from './useConceptGraphImage';
import { useOpenConceptCanvas } from './useOpenConceptCanvas';

const noop = () => {};

/**
 * Связи схемы случая с несохранёнными правками и их правка (patchConcept →
 * автосохранение) — одни на лист «Схема случая» и журнал техник вкладки «Задания».
 */
export function clientConceptLinks(detail: Pick<ClientDetail, 'concept' | 'localConcept' | 'activeSchemaIds' | 'patchConcept'>) {
  const source = conceptGraphSource({ ...detail.concept, ...detail.localConcept });
  const handlers = conceptGraphHandlers({
    modeIds: source.modeIds,
    modeLinks: source.modeLinks,
    schemaLinks: source.schemaLinks,
    schemaIds: detail.activeSchemaIds,
    patch: detail.patchConcept,
  });
  return { source, handlers };
}

/**
 * Всё, что нужно листу «Схема случая» вкладки концептуализации, в одном месте: источник
 * схемы с несохранёнными правками, обработчики правок (те же patchConcept /
 * toggleModeId, что у «Полей»), «Скачать картинкой» и «Открыть на холсте».
 * Граф рисуется только в листе; `graphRef` (создаёт
 * вызывающий) указывает на его контейнер: картинка снимает его.
 *
 * `concept_graph_open` ConceptGraph шлёт при каждом монтировании, то есть на каждое открытие листа;
 * повторное в рамках одного листа отбрасывается.
 */
export function useClientConceptGraph(
  detail: ClientDetail,
  graphRef: RefObject<HTMLDivElement | null>,
  onOpenCanvas?: (mapId: number) => void,
) {
  const { toggleModeId } = detail;
  const opened = useRef(false);
  const image = useConceptGraphImage(graphRef);
  const { source, handlers } = clientConceptLinks(detail);
  const canvas = useOpenConceptCanvas({
    clientId: detail.selectedClient?.telegramId,
    source,
    onOpened: onOpenCanvas ?? noop,
  });
  const track = useCallback((name: string, ...rest: [meta?: Record<string, unknown>]) => {
    if (name === CONCEPT_GRAPH_OPEN_EVENT) {
      if (opened.current) return;
      opened.current = true;
    }
    api.trackEvent(name, ...rest);
  }, []);

  return {
    image,
    canvas: onOpenCanvas ? canvas : undefined,
    graphProps: {
      source,
      onToggleMode: toggleModeId,
      onChangeLink: handlers.onChangeLink,
      onChangeSchemaLink: handlers.onChangeSchemaLink,
      onToggleSchema: handlers.onToggleSchema,
      onAddSchema: handlers.onAddSchema,
      track,
    },
  };
}
