import { useState } from 'react';
import { api } from '../../../api';
import { getModeById, getSchemaById } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';
import type { GuideClientContextKind } from '../../../../../shared/src/share/analyticsCabinetGuide';
import type { ConceptGuideActions } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import { GuideLinkRows, type GuideLink } from '../guide/GuideLinkRows';
import { modeGuideLook, schemaGuideLook } from '../guide/guideLook';
import { useGuideClient } from '../guide/guideClientContext';
import { GuideForClientSheet } from '../guide/marks/GuideForClientSheet';

const ALL = 'all';
const track = (kind: GuideClientContextKind) => api.trackEvent('guide_client_context_open', { from: 'concept', kind });
const rows = (ids: readonly string[], name: (id: string) => string | undefined, sub: string): GuideLink[] =>
  ids.flatMap((id) => { const n = name(id); return n ? [{ id, name: n, sub }] : []; });

/**
 * Блок «В справочнике» вкладки «Концептуализация», в обоих видах: режимы и схемы клиента строками, тап — лист справочника
 * в контексте клиента (guide.onOpenMode/onOpenSchema из useConceptGuide); последняя строка — весь справочник для него.
 * Клиента или контекста нет — блока нет. Событие guide_client_context_open — какая строка открыта, без клиента и записи.
 */
export function ConceptGuideBlock({ guide }: { guide: Pick<ConceptGuideActions, 'onOpenMode' | 'onOpenSchema'> }) {
  const ctx = useGuideClient();
  const [all, setAll] = useState(false);
  if (!ctx) return null;
  const open = (kind: 'mode' | 'schema', id: string) => {
    track(kind);
    if (kind === 'mode') guide.onOpenMode(id);
    else guide.onOpenSchema(id);
  };
  const openAll = () => {
    track('all');
    setAll(true);
  };
  const modes = rows(ctx.modeIds, (id) => getModeById(id)?.name, 'Режим');
  const schemas = rows(ctx.schemaIds, (id) => getSchemaById(id)?.name, 'Схема');
  return (
    <section aria-label="В справочнике" className="gd-concept-block">
      <h3 className="ds-label gd-label">В справочнике</h3>
      <p className="ds-sub">Что обычно делают с режимами и схемами этого клиента — по книгам схема-терапии</p>
      {modes.length > 0 && <GuideLinkRows items={modes} look={modeGuideLook} onOpen={(id) => open('mode', id)} />}
      {schemas.length > 0 && <GuideLinkRows items={schemas} look={schemaGuideLook} onOpen={(id) => open('schema', id)} />}
      <GuideLinkRows items={[{ id: ALL, name: `Весь справочник для клиента: ${ctx.client.name}` }]} onOpen={openAll} />
      {all && <GuideForClientSheet client={ctx.client} onClose={() => setAll(false)} />}
    </section>
  );
}
