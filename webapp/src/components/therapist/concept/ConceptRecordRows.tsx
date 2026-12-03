import { useState, type CSSProperties, type ReactNode } from 'react';
import { buildConceptGraph } from '../../../../../shared/src/therapy/conceptGraph/conceptGraphModel';
import { findModeLink } from '../../../../../shared/src/therapy/conceptGraph/modeLinks';
import { findSchemaLink } from '../../../../../shared/src/therapy/conceptGraph/schemaLinks';
import { ConceptModeEditor } from '../../../../../shared/src/therapy/conceptGraph/ConceptModeEditor';
import { ConceptSchemaEditor } from '../../../../../shared/src/therapy/conceptGraph/ConceptSchemaEditor';
import { useTr } from '../../../utils/addressForm';
import { groupModesByGroup } from '../clientModeGroups';
import { groupSchemasByDomain, type TermGroup } from '../clientOverviewModel';
import { clientConceptLinks } from '../useClientConceptGraph';
import type { ClientDetail } from '../clientSheetTypes';
import { useGuideTermOpen } from '../guide/guideTermContext';
import '../../../styles/therapist-concept.css';

const PREVIEW_MAX = 90;
const cut = (s: string) => (s.length > PREVIEW_MAX ? `${s.slice(0, PREVIEW_MAX).trimEnd()}…` : s);

// Группа (домен, группа режимов) — тихая подпись; запись — строка: название, превью, тап раскрывает редактор на месте.
function Groups({ groups, preview, editor }: {
  groups: TermGroup[];
  preview: (id: string) => string;
  editor: (id: string, close: () => void) => ReactNode;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  if (groups.length === 0) return null;
  return (
    <div className="tcp-rec">
      {groups.map((g) => (
        <div key={g.id} className="tcp-rec-dom tone-border" style={{ '--h': g.hue } as CSSProperties}>
          <div className="tcp-rec-head"><span className="ds-label">{g.name}</span></div>
          <ul className="tcp-rec-list">
            {g.items.map((s) => {
              const open = openId === s.id;
              const text = preview(s.id);
              return (
                <li key={s.id}>
                  <button type="button" className="tcp-rec-row" aria-expanded={open} onClick={() => setOpenId(open ? null : s.id)}>
                    <span className="tcp-rec-name">{s.name}</span>
                    {text && <span className="tcp-rec-text">{text}</span>}
                  </button>
                  {open && editor(s.id, () => setOpenId(null))}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

// Записи клиента про схемы и режимы в виде «Поля»: те же редакторы и тот же путь правки (patchConcept), что в виде «Схема».
export function ConceptRecordRows({ detail, kind }: { detail: ClientDetail; kind: 'schema' | 'mode' }) {
  const tr = useTr();
  const openRef = useGuideTermOpen();
  const { source, handlers } = clientConceptLinks(detail);
  const graph = buildConceptGraph(source, tr);
  if (kind === 'schema') {
    const cards = new Map(graph.schemas.map((c) => [c.id, c]));
    return (
      <Groups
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
    <Groups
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
