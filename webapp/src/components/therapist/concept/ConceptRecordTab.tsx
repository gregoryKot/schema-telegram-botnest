import { useState } from 'react';
import { ConceptModePicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptModePicker';
import { ConceptSchemaPicker } from '../../../../../shared/src/therapy/conceptGraph/ConceptSchemaPicker';
import { PAPER_HUE, domainLook, modeGroupLook } from '../../../../../shared/src/theme/entityLook';
import { GuideGroupCard } from '../../../sections/guide/GuideGroupCard';
import type { ReferenceGroup } from '../../../sections/guide/guideReferenceModel';
import type { ClientDetail } from '../clientSheetTypes';
import type { RecordGroup, RecordKind, RecordRef } from './conceptTabModel';

const toReference = (kind: RecordKind, g: RecordGroup): ReferenceGroup => ({
  key: g.id, title: g.title, hint: g.hint,
  look: (kind === 'schema' ? domainLook(g.id) : modeGroupLook(g.id)) ?? { hue: PAPER_HUE.straw },
  items: g.items.map((r) => ({ kind, id: r.id, name: r.name, sub: r.note })),
});

// «Схемы» и «Режимы»: записи клиента карточками групп справочника (тап по группе раскрывает записи, тап по записи —
// лист записи); «+ Добавить схему/режим» раскрывает прежний выбор из всех схем или режимов, «Готово» его сворачивает.
export function ConceptRecordTab({ kind, groups, detail, onOpen, adding: addingAtStart = false }: {
  kind: RecordKind; groups: RecordGroup[]; detail: ClientDetail; onOpen: (ref: RecordRef) => void;
  /** Выбор раскрыт сразу: «Добавить первую схему» пустого состояния. */
  adding?: boolean;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [adding, setAdding] = useState(addingAtStart);
  const word = kind === 'schema' ? 'схему' : 'режим';
  return (
    <div className="gr-list gr-list--cards">
      {groups.length > 0 && (
        <div className="gr-rows">
          {groups.map((g) => (
            <GuideGroupCard
              key={g.id} records group={toReference(kind, g)} open={openKey === g.id}
              onToggle={() => setOpenKey(openKey === g.id ? null : g.id)} onOpen={(item) => onOpen({ kind, id: item.id })}
            />
          ))}
        </div>
      )}
      {adding ? (
        <section className="tcp-picker" aria-label={kind === 'schema' ? 'Все схемы' : 'Все режимы'}>
          {kind === 'schema'
            ? <ConceptSchemaPicker activeIds={detail.activeSchemaIds} onToggle={detail.toggleSchemaId} />
            : <ConceptModePicker activeModeIds={detail.activeModeIds} onToggle={detail.toggleModeId} />}
          <button type="button" className="ds-btn ds-btn--secondary tcp-picker-done" onClick={() => setAdding(false)}>Готово</button>
        </section>
      ) : (
        <button type="button" className="ds-link tcp-add" aria-expanded={false} onClick={() => setAdding(true)}>+ Добавить {word}</button>
      )}
    </div>
  );
}
