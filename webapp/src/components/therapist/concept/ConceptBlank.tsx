import { useState } from 'react';
import { Disclosure, DS_FOLD } from '../../../../../shared/src/components/Disclosure';
import { domainLook } from '../../../../../shared/src/theme/entityLook';
import { BlankSection as Section } from '../blank/BlankSection';
import type { ClientDetail } from '../clientSheetTypes';
import { useGuideTermOpen } from '../guide/guideTermContext';
import { ConceptBlankText } from './ConceptBlankText';
import { ConceptConcernCard } from './ConceptConcernCard';
import { ConceptLegacyNotes } from './ConceptLegacyNotes';
import { ConceptModeSheets } from './ConceptModeSheets';
import { ConceptPicker } from './ConceptPicker';
import { ConceptSchemaRows } from './ConceptSchemaRows';
import { blankNeeds, modeSheets, textLines } from './conceptBlankModel';
import type { ConceptValues } from './conceptSections';
import { ConceptBlankAdds } from './ConceptBlankAdds';
import { useBlankEditing } from './useBlankEditing';
import { cycleLines } from './conceptCycleModel';
import type { RecordKind, RecordRef } from './conceptTabModel';
import type { ConceptRecords } from './useConceptRecords';
import type { ConceptTextField } from '../../../../../shared/src/therapy/clientSheetHelpers';

const TILE = 'ds-card ds-card--tile tcp-part';

// «Бланк случая»: весь случай на одном экране. Запрос, цель, ранний опыт; схемы и потребности; триггеры, режимы и цикл: какой режим включает какой.
// Править можно тапом по разделу; пустые разделы — кнопками одним рядом сверху.
export function ConceptBlank({ detail, records, onOpen, notes, picker: pickerAtStart = null }: {
  detail: ClientDetail; records: ConceptRecords; onOpen: (ref: RecordRef) => void; notes: ConceptTextField[];
  /** Выбор раскрыт сразу: «Добавить первую схему» пустого состояния. */
  picker?: RecordKind | null;
}) {
  const [picker, setPicker] = useState<RecordKind | null>(pickerAtStart);
  const openTerm = useGuideTermOpen();
  const needs = blankNeeds(records.graph);
  const [editing, mark] = useBlankEditing();
  const values = detail.localConcept as ConceptValues;
  const shown = (f: ConceptTextField) => textLines(values[f]).length > 0 || editing.has(f);
  const text = (field: ConceptTextField, title: string, big = false, toLines?: (t: string) => string[]) => (
    <ConceptBlankText detail={detail} field={field} title={title} big={big} add={`+ ${title}`} toLines={toLines} startOpen={editing.has(field)} onEditing={(open) => mark(field, open)} />
  );
  const schemas = records.schemas.flatMap((g) => g.items.map((s) => ({ ...s, sign: domainLook(g.id)?.sign })));
  const sheets = modeSheets(records.modes);
  const hasModes = sheets.some((s) => s.items.length > 0);
  const request = shown('currentProblems') || detail.activeConcernIds.length > 0 || editing.has('concern');
  const add = (kind: RecordKind, label: string) => <button type="button" className="ds-link tcp-add tcp-blank-act" onClick={() => setPicker(kind)}>{label}</button>;
  return (
    <>
    <ConceptBlankAdds items={[
      !request && { label: 'Запрос', sign: 'talk', open: () => mark('currentProblems', true) },
      !shown('goals') && { label: 'Цель', sign: 'horizon', open: () => mark('goals', true) },
      !shown('earlyExperience') && { label: 'Ранний опыт', sign: 'roots', open: () => mark('earlyExperience', true) },
      schemas.length === 0 && picker !== 'schema' && { label: 'Схемы', sign: 'layers', open: () => setPicker('schema') },
      !shown('triggers') && { label: 'Триггеры', sign: 'flare', open: () => mark('triggers', true) },
      !hasModes && picker !== 'mode' && { label: 'Режимы', sign: 'cluster', open: () => setPicker('mode') },
      !shown('modeTransitions') && { label: 'Цикл режимов', sign: 'wheel', open: () => mark('modeTransitions', true) },
    ]} />
    <div className="tcp-blank tcp-blank--case" data-export-skip>
      <div className="tcp-blank-col">
        {request && <Section title="Запрос" className="tcp-lead">
          {text('currentProblems', 'Запрос', true)}
          <div className="tcp-blank-concern"><ConceptConcernCard detail={detail} onEditing={(open) => mark('concern', open)} /></div>
        </Section>}
        {shown('goals') && <Section title="Цель" className={TILE}>{text('goals', 'Цель')}</Section>}
        {shown('earlyExperience') && <Section title="Ранний опыт" className={TILE}>{text('earlyExperience', 'Ранний опыт')}</Section>}
      </div>
      <div className="tcp-blank-col">
        {schemas.length > 0 && <Section title="Схемы" className={TILE} action={add('schema', '+ схема')}>
          <ConceptSchemaRows rows={schemas} onOpen={onOpen} />
        </Section>}
        {needs.length > 0 && <Section title="Потребности" className={TILE}>
          <ul className="tcp-blank-needs">
            {needs.map((n) => (
              <li key={n.id}>
                {openTerm
                  ? <button type="button" className="tcp-blank-line tcp-blank-need" onClick={() => openTerm({ kind: 'need', id: n.id })}>{n.name}<span className="tcp-blank-status"> · {n.statusLabel}</span></button>
                  : <span className="tcp-blank-line">{n.name}<span className="tcp-blank-status"> · {n.statusLabel}</span></span>}
              </li>
            ))}
          </ul>
        </Section>}
      </div>
      <div className="tcp-blank-col">
        {shown('triggers') && <Section title="Триггеры" className={TILE}>{text('triggers', 'Триггеры')}</Section>}
        {hasModes && <Section title="Режимы" className={TILE} action={add('mode', '+ режим')}>
          <ConceptModeSheets sheets={sheets} onOpen={onOpen} />
        </Section>}
        {shown('modeTransitions') && <Section title="Цикл режимов" className={TILE}>{text('modeTransitions', 'Цикл режимов', false, (t) => cycleLines(t, [...records.schemas, ...records.modes]))}</Section>}
      </div>
    </div>
    {notes.length > 0 && (
      <section aria-label="Заметки" className="tcp-blank-notes" data-export-skip>
        <Disclosure title="Заметки" classes={DS_FOLD} keepMounted>
          <ConceptLegacyNotes detail={detail} keys={notes} />
        </Disclosure>
      </section>
    )}
    {picker && <ConceptPicker kind={picker} detail={detail} onDone={() => setPicker(null)} />}
    </>
  );
}
