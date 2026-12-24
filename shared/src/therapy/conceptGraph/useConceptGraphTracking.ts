import { useCallback, useEffect, useRef } from 'react';
import {
  CONCEPT_GRAPH_OPEN_EVENT,
  CONCEPT_MODE_LINKED_EVENT,
  CONCEPT_SCHEMA_LINKED_EVENT,
} from '../../share/analytics';

type Track = (name: string, meta?: Record<string, unknown>) => void;

/**
 * Аналитика графической концептуализации (правило №8), общая для обоих
 * фронтендов: `concept_graph_open` — один раз на монтирование графа,
 * `concept_mode_linked` — один раз на режим за монтирование, при первом
 * изменении его связи, `concept_schema_linked` — то же для схемы. Без меты: id и текст в событие не идут (№7).
 */
export function useConceptGraphTracking(trackEvent: Track): {
  markLinked: (modeId: string) => void;
  markSchemaLinked: (schemaId: string) => void;
} {
  const opened = useRef(false);
  const linked = useRef(new Set<string>());
  const schemaLinked = useRef(new Set<string>());

  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    trackEvent(CONCEPT_GRAPH_OPEN_EVENT);
  }, [trackEvent]);

  const markLinked = useCallback(
    (modeId: string) => {
      if (linked.current.has(modeId)) return;
      linked.current.add(modeId);
      trackEvent(CONCEPT_MODE_LINKED_EVENT);
    },
    [trackEvent],
  );

  const markSchemaLinked = useCallback(
    (schemaId: string) => {
      if (schemaLinked.current.has(schemaId)) return;
      schemaLinked.current.add(schemaId);
      trackEvent(CONCEPT_SCHEMA_LINKED_EVENT);
    },
    [trackEvent],
  );

  return { markLinked, markSchemaLinked };
}
