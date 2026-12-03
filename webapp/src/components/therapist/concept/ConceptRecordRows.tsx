import { buildConceptGraph } from '../../../../../shared/src/therapy/conceptGraph/conceptGraphModel';
import { findModeLink } from '../../../../../shared/src/therapy/conceptGraph/modeLinks';
import { findSchemaLink } from '../../../../../shared/src/therapy/conceptGraph/schemaLinks';
import { ConceptModeEditor } from '../../../../../shared/src/therapy/conceptGraph/ConceptModeEditor';
import { ConceptSchemaEditor } from '../../../../../shared/src/therapy/conceptGraph/ConceptSchemaEditor';
import { useTr } from '../../../utils/addressForm';
import { groupModesByGroup } from '../clientModeGroups';
import { groupSchemasByDomain } from '../clientOverviewModel';
import { clientConceptLinks } from '../useClientConceptGraph';
import type { ClientDetail } from '../clientSheetTypes';
import { useGuideTermOpen } from '../guide/guideTermContext';
import { RecordGroups, type RecordFocus } from './ConceptRecordGroups';
export type { RecordFocus };

const PREVIEW_MAX = 90;
const cut = (s: string) => (s.length > PREVIEW_MAX ? `${s.slice(0, PREVIEW_MAX).trimEnd()}…` : s);

// Записи клиента про схемы и режимы в «Полях»: те же редакторы и тот же путь правки (patchConcept), что у листа «Схема случая».
export function ConceptRecordRows({ detail, kind, focus }: { detail: ClientDetail; kind: 'schema' | 'mode'; focus?: RecordFocus | null }) {
  const tr = useTr();
  const openRef = useGuideTermOpen();
  const { source, handlers } = clientConceptLinks(detail);
  const graph = buildConceptGraph(source, tr);
  if (kind === 'schema') {
    const cards = new Map(graph.schemas.map((c) => [c.id, c]));
    return (
      <RecordGroups
        kind="schema" focus={focus}
        groups={groupSchemasByDomain(detail.activeSchemaIds)}
        preview={(id) => cut(findSchemaLink(source.schemaLinks, id).belief)}
        editor={(id, close) => {
          const card = cards.get(id);
          if (!card) return null;
          return (
            <ConceptSchemaEditor
              card={card}
              link={findSchemaLink(source.schemaLinks, id)}
              onChangeLink={handlers.onChangeSchemaLink}
              onRemove={handlers.onToggleSchema}
              onClose={close}
              onOpenRef={openRef ? () => openRef({ kind: 'schema', id }) : undefined}
            />
          );
        }}
      />
    );
  }
  const cards = new Map(Object.values(graph.lanes).flat().map((c) => [c.modeId, c]));
  return (
    <RecordGroups
      kind="mode" focus={focus}
      groups={groupModesByGroup(detail.activeModeIds)}
      preview={(id) => cut([cards.get(id)?.alias, cards.get(id)?.manifest].filter(Boolean).join(' · '))}
      editor={(id, close) => {
        const card = cards.get(id);
        if (!card) return null;
        return (
          <ConceptModeEditor
            card={card}
            link={findModeLink(source.modeLinks, id)}
            conceptSchemaIds={source.schemaIds}
            onChangeLink={handlers.onChangeLink}
            onAddSchema={handlers.onAddSchema}
            onToggleMode={detail.toggleModeId}
            onClose={close}
            onOpenRef={openRef ? () => openRef({ kind: 'mode', id }) : undefined}
          />
        );
      }}
    />
  );
}
