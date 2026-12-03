import { SelectedModes, SelectedSchemas } from './concept/ConceptSelected';
import type { ClientDetail } from './clientSheetTypes';
import { clientConceptLinks } from './useClientConceptGraph';

const LIMIT = 10;

/** Формула «Обзора»: схемы по доменам и режимы по группам, по десять названий; режим — со словами клиента. Секция без пунктов не рисуется. */
export function ClientOverviewFormula({ detail }: { detail: ClientDetail }) {
  const { activeSchemaIds, activeModeIds } = detail;
  const aliases: Record<string, string> = {};
  if (activeModeIds.length > 0) {
    for (const l of clientConceptLinks(detail).source.modeLinks) if (l.alias.trim()) aliases[l.modeId] = l.alias.trim();
  }
  return (
    <>
      {activeSchemaIds.length > 0 && (
        <section className="tk-sec">
          <h2 className="ds-label tk-sec-label">Схемы · {activeSchemaIds.length}</h2>
          <SelectedSchemas ids={activeSchemaIds} limit={LIMIT} />
        </section>
      )}
      {activeModeIds.length > 0 && (
        <section className="tk-sec">
          <h2 className="ds-label tk-sec-label">Режимы · {activeModeIds.length}</h2>
          <SelectedModes ids={activeModeIds} limit={LIMIT} aliases={aliases} />
        </section>
      )}
    </>
  );
}
