import { useState } from 'react';
import { domainLook } from '../../../../../shared/src/theme/entityLook';
import { SignArt } from '../../art/SignArt';
import { BlankSection as Section } from '../blank/BlankSection';
import type { ClientDetail } from '../clientSheetTypes';
import { useGuideTermOpen } from '../guide/guideTermContext';
import { ConceptBlankText } from './ConceptBlankText';
import { ConceptConcernCard } from './ConceptConcernCard';
import { ConceptLegacyNotes } from './ConceptLegacyNotes';
import { ConceptModeSheets } from './ConceptModeSheets';
import { ConceptPicker } from './ConceptPicker';
import { blankNeeds, modeSheets, textLines } from './conceptBlankModel';
import type { ConceptValues } from './conceptSections';
import { ConceptBlankAdds } from './ConceptBlankAdds';
import { useBlankEditing } from './useBlankEditing';
import { cycleLines } from './conceptCycleModel';
import type { RecordKind, RecordRef } from './conceptTabModel';
import type { ConceptRecords } from './useConceptRecords';
import type { ConceptTextField } from '../../../../../shared/src/therapy/clientSheetHelpers';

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
  const picked = (kind: RecordKind) => picker === kind && <ConceptPicker kind={kind} detail={detail} onDone={() => setPicker(null)} />;
  const add = (kind: RecordKind, label: string) => <button type="button" className="ds-link tcp-add tcp-blank-more" onClick={() => setPicker(kind)}>{label}</button>;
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
        {request && <Section sign="talk" title="Запрос">
          {text('currentProblems', 'Запрос', true)}
          <div className="tcp-blank-concern"><ConceptConcernCard detail={detail} onEditing={(open) => mark('concern', open)} /></div>
        </Section>}
        {shown('goals') && <Section sign="horizon" title="Цель">{text('goals', 'Цель', true)}</Section>}
        {shown('earlyExperience') && <Section sign="roots" title="Ранний опыт">{text('earlyExperience', 'Ранний опыт')}</Section>}
      </div>
      <div className="tcp-blank-col">
        {(schemas.length > 0 || picker === 'schema') && <Section sign="layers" title="Схемы" action={picker !== 'schema' && add('schema', '+ схема')}>
          {schemas.map((s) => (
            <button key={s.id} type="button" className="tcp-blank-sch" onClick={() => onOpen({ kind: 'schema', id: s.id })}>
              {s.sign ? <SignArt sign={s.sign} size="nav" /> : <span />}
              <span><b>{s.term}</b><span className={s.note ? undefined : 'tcp-blank-quiet'}>{s.note || '+ убеждение'}</span></span>
            </button>
          ))}
          {picked('schema')}
        </Section>}
        {needs.length > 0 && <Section sign="need_attachment" title="Потребности">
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
        {notes.length > 0 && (
          <section aria-label="Заметки">
            <h3 className="ds-label tcp-blank-notes">Заметки</h3>
            <ConceptLegacyNotes detail={detail} keys={notes} />
          </section>
        )}
      </div>
      <div className="tcp-blank-col">
        {shown('triggers') && <Section sign="flare" title="Триггеры">{text('triggers', 'Триггеры')}</Section>}
        {(hasModes || picker === 'mode') && <Section sign="cluster" title="Режимы" action={picker !== 'mode' && add('mode', '+ режим')}>
          <ConceptModeSheets sheets={sheets} onOpen={onOpen} />
          {picked('mode')}
        </Section>}
        {shown('modeTransitions') && <Section sign="wheel" title="Цикл режимов">{text('modeTransitions', 'Цикл режимов', false, (t) => cycleLines(t, [...records.schemas, ...records.modes]))}</Section>}
      </div>
    </div>
    </>
  );
}
