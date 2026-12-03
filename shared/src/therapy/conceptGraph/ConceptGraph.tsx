import { useState } from 'react';
import type { ConceptModeLink, ConceptSchemaLink } from '../../apiTypes';
import { buildConceptGraph } from './conceptGraphModel';
import type { ConceptGraphSource } from './conceptGraphTypes';
import { findModeLink } from './modeLinks';
import { findSchemaLink } from './schemaLinks';
import { useConceptGraphTracking } from './useConceptGraphTracking';
import { ConceptDiagram } from './diagram/ConceptDiagram';
import { ConceptAddPanel } from './ConceptAddPanel';
import type { AddSection } from './diagram/diagramTypes';
import { ConceptGraphIntro } from './ConceptGraphIntro';
import { ConceptGraphEmpty } from './ConceptGraphEmpty';
import { openCards, type Open } from './conceptGraphOpen';
import { useOpenRequest, type OpenRequest } from './useOpenRequest';
import { ConceptGraphFooter } from './ConceptGraphFooter';
import { ConceptModeEditor } from './ConceptModeEditor';
import { ConceptSchemaEditor } from './ConceptSchemaEditor';
import { useTr } from '../../utils/addressForm';
import type { ConceptGuideActions } from './conceptGuide';
import { graphColumnStyle } from './graphStyles';

/**
 * Схема случая: диаграмма с кругом базовых потребностей в центре (схемы с
 * убеждением и опытом слева, режимы ещё левее, Здоровый Взрослый справа), под
 * ней редактор открытой фигуры, порядок смены режимов и подсказки «чего не хватает».
 * Пустая схема — сцена и «Отметить схемы». `guide` — подсказки терапевту (#995).
 */
export function ConceptGraph({
  source,
  onToggleMode,
  onChangeLink,
  onChangeSchemaLink,
  onToggleSchema,
  onAddSchema,
  track,
  guide,
  markCounts,
  focus,
}: {
  source: ConceptGraphSource;
  onToggleMode: (modeId: string) => void;
  onChangeLink: (link: ConceptModeLink) => void;
  onChangeSchemaLink: (link: ConceptSchemaLink) => void;
  onToggleSchema: (schemaId: string) => void;
  onAddSchema: (schemaId: string) => void;
  track: (name: string, meta?: Record<string, unknown>) => void;
  guide?: ConceptGuideActions;
  /** Отметки «Про клиента» по статье (`schema:<id>`, `mode:<id>`) — счётчик на узле (#1484). */
  markCounts?: ReadonlyMap<string, number>;
  /** Открыть редактор по просьбе снаружи (сводка «Коротко»). */
  focus?: OpenRequest;
}) {
  const tr = useTr();
  const [open, setOpen] = useState<Open>(null);
  const [add, setAdd] = useState<AddSection | null>(null);
  useOpenRequest(focus, setOpen);
  const { markLinked, markSchemaLinked } = useConceptGraphTracking(track);
  const graph = buildConceptGraph(source, tr);
  const empty = graph.modeCount === 0 && graph.schemas.length === 0;

  const { modeCard, schemaCard } = openCards(graph, open);
  const toggleOpen = (kind: 'mode' | 'schema', id: string) =>
    setOpen((cur) =>
      cur?.kind === kind && cur.id === id ? null : { kind, id },
    );
  // Снятый с карты режим не «воскресает» открытым редактором при повторном добавлении.
  const toggleMode = (modeId: string) => {
    if (open?.kind === 'mode' && open.id === modeId) setOpen(null);
    onToggleMode(modeId);
  };
  const toggleSchema = (schemaId: string) => {
    if (open?.kind === 'schema' && open.id === schemaId) setOpen(null);
    onToggleSchema(schemaId);
  };

  return (
    <div style={graphColumnStyle}>
      {(!empty || add) && <ConceptGraphIntro needLinks={graph.needLinks} />}
      {empty && !add ? (
        <ConceptGraphEmpty onStart={() => setAdd('schemas')} />
      ) : (
        <ConceptDiagram
          graph={graph}
          edit={{
            openId:
              open && (modeCard || schemaCard)
                ? `${open.kind}:${open.id}`
                : null,
            addOpen: add,
            panel: add && (
              <ConceptAddPanel
                section={add}
                modeIds={source.modeIds}
                schemaIds={graph.schemas.map((s) => s.id)}
                onToggleMode={toggleMode}
                onToggleSchema={toggleSchema}
                onClose={() => setAdd(null)}
              />
            ),
            markCounts,
            onOpenMode: (id) => toggleOpen('mode', id),
            onOpenSchema: (id) => toggleOpen('schema', id),
            onAdd: (section) =>
              setAdd((cur) => (cur === section ? null : section)),
          }}
        />
      )}
      {modeCard && (
        <ConceptModeEditor
          key={modeCard.modeId}
          card={modeCard}
          link={findModeLink(source.modeLinks, modeCard.modeId)}
          conceptSchemaIds={source.schemaIds}
          onChangeLink={(link) => {
            markLinked(link.modeId);
            onChangeLink(link);
          }}
          onAddSchema={onAddSchema}
          onToggleMode={toggleMode}
          onClose={() => setOpen(null)}
          guide={guide}
          onOpenRef={guide && (() => guide.onOpenMode(modeCard.modeId))}
        />
      )}
      {schemaCard && (
        <ConceptSchemaEditor
          key={schemaCard.id}
          card={schemaCard}
          link={findSchemaLink(source.schemaLinks, schemaCard.id)}
          onChangeLink={(link) => {
            markSchemaLinked(link.schemaId);
            onChangeSchemaLink(link);
          }}
          onRemove={toggleSchema}
          onClose={() => setOpen(null)}
          guide={guide}
          onOpenRef={guide && (() => guide.onOpenSchema(schemaCard.id))}
        />
      )}
      <ConceptGraphFooter graph={graph} />
    </div>
  );
}
