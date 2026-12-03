import { CONCEPT_FIELD_TEXT_MAX } from '../../../../../shared/src/limits/textLimits';
import type { ConceptTextField } from '../../../../../shared/src/therapy/clientSheetHelpers';
import { PAPER_HUE, type SignKey } from '../../../../../shared/src/theme/entityLook';
import { CONCEPT_FIELDS } from '../clientSheetHelpers';
import type { ClientDetail } from '../clientSheetTypes';
import { ConceptArea } from './ConceptArea';
import { ConceptConcernCard } from './ConceptConcernCard';
import { ConceptPickCard } from './ConceptPickCard';
import type { ConceptValues } from './conceptSections';

// Плитка свободного текста: в покое — текст, «Изменить» — прежнее поле (ConceptArea, предел сервера) на месте.
function TextTile({ detail, field, hue, sign }: { detail: ClientDetail; field: ConceptTextField; hue: number; sign: SignKey }) {
  const meta = CONCEPT_FIELDS.find((f) => f.key === field);
  const value = (detail.localConcept as ConceptValues)[field] ?? '';
  return (
    <ConceptPickCard
      title={meta?.label ?? field} hue={hue} sign={sign} empty={!value.trim()}
      selected={value.trim() ? <p className="tcp-tile-text">{value}</p> : <p className="tcp-tile-empty">Пока пусто.</p>}
      editor={<ConceptArea value={value} placeholder={meta?.placeholder ?? ''} onChange={(v) => detail.patchConcept({ [field]: v.slice(0, CONCEPT_FIELD_TEXT_MAX) })} />}
    />
  );
}

// «Запрос и цели»: три бумажные плитки, как «Потребности» справочника — запрос из справочника, проблемы, цели.
export function ConceptGoalsTab({ detail }: { detail: ClientDetail }) {
  return (
    <div className="tcp-tiles">
      <ConceptConcernCard detail={detail} />
      <TextTile detail={detail} field="currentProblems" hue={PAPER_HUE.clay} sign="pebbles" />
      <TextTile detail={detail} field="goals" hue={PAPER_HUE.moss} sign="path_autonomy" />
    </div>
  );
}
