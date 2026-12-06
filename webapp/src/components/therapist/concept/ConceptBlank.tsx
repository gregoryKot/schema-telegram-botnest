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
import { blankNeeds, modeSheets } from './conceptBlankModel';
import { cycleLines } from './conceptCycleModel';
import type { RecordKind, RecordRef } from './conceptTabModel';
import type { ConceptRecords } from './useConceptRecords';
import type { ConceptTextField } from '../../../../../shared/src/therapy/clientSheetHelpers';

// «Бланк случая»: весь случай на одном экране. Слева запрос, ранний опыт, потребности, схемы; справа триггеры, режимы, цель.
// Под режимами — цикл: какой режим включает какой. Править можно тапом по разделу; пустое — тихий «+». Ниже слева — прежние разделы с текстом.
export function ConceptBlank({ detail, records, onOpen, notes, picker: pickerAtStart = null }: {
  detail: ClientDetail; records: ConceptRecords; onOpen: (ref: RecordRef) => void; notes: ConceptTextField[];
  /** Выбор раскрыт сразу: «Добавить первую схему» пустого состояния. */
  picker?: RecordKind | null;
}) {
  const [picker, setPicker] = useState<RecordKind | null>(pickerAtStart);
  const openTerm = useGuideTermOpen();
  const needs = blankNeeds(records.graph);
  const text = (field: ConceptTextField, title: string, add: string, big = false) => (
    <ConceptBlankText detail={detail} field={field} title={title} big={big} add={add} />
  );
  const schemas = records.schemas.flatMap((g) => g.items.map((s) => ({ ...s, sign: domainLook(g.id)?.sign })));
  const picked = (kind: RecordKind) => picker === kind && <ConceptPicker kind={kind} detail={detail} onDone={() => setPicker(null)} />;
  return (
    <div className="tcp-blank" data-export-skip>
      <div className="tcp-blank-col">
        <Section sign="talk" title="Запрос">
          {text('currentProblems', 'Запрос', '+ запрос', true)}
          <div className="tcp-blank-concern"><ConceptConcernCard detail={detail} /></div>
        </Section>
        <Section sign="roots" title="Ранний опыт">{text('earlyExperience', 'Ранний опыт', '+ ранний опыт')}</Section>
        <Section sign="need_attachment" title="Потребности">
          {needs.length === 0 ? <p className="tcp-blank-quiet">Появятся из схем и здоровых режимов.</p> : (
            <ul className="tcp-blank-needs">
              {needs.map((n) => (
                <li key={n.id}>
                  {openTerm
                    ? <button type="button" className="tcp-blank-line tcp-blank-need" onClick={() => openTerm({ kind: 'need', id: n.id })}>{n.name}<span className="tcp-blank-status"> · {n.statusLabel}</span></button>
                    : <span className="tcp-blank-line">{n.name}<span className="tcp-blank-status"> · {n.statusLabel}</span></span>}
                </li>
              ))}
            </ul>
          )}{needs.length > 0 && <p className="tcp-blank-quiet">Статус виден по связям: схема блокирует потребность, здоровый режим даёт опору.</p>}
        </Section>
        <Section sign="layers" title="Схемы">
          {schemas.map((s) => (
            <button key={s.id} type="button" className="tcp-blank-sch" onClick={() => onOpen({ kind: 'schema', id: s.id })}>
              {s.sign ? <SignArt sign={s.sign} size="nav" /> : <span />}
              <span><b>{s.term}</b><span className={s.note ? undefined : 'tcp-blank-quiet'}>{s.note || '+ убеждение'}</span></span>
            </button>
          ))}
          {picked('schema') || <button type="button" className="ds-link tcp-add" onClick={() => setPicker('schema')}>+ схема</button>}
        </Section>
        {notes.length > 0 && (
          <section aria-label="Заметки">
            <h3 className="ds-label tcp-blank-notes">Заметки</h3>
            <ConceptLegacyNotes detail={detail} keys={notes} />
          </section>
        )}
      </div>
      <div className="tcp-blank-col">
        <Section sign="flare" title="Триггеры">{text('triggers', 'Триггеры', '+ триггеры')}</Section>
        <Section sign="cluster" title="Режимы">
          <ConceptModeSheets sheets={modeSheets(records.modes)} onOpen={onOpen} onAdd={() => setPicker('mode')} />
          {picked('mode') || <button type="button" className="ds-link tcp-add" onClick={() => setPicker('mode')}>+ режим</button>}
        </Section>
        <Section sign="wheel" title="Цикл режимов">
          <ConceptBlankText detail={detail} field="modeTransitions" title="Цикл режимов" add="+ переход: Режим → Режим"
            toLines={(t) => cycleLines(t, [...records.schemas, ...records.modes])} />
        </Section>
        <Section sign="horizon" title="Цель">{text('goals', 'Цель', '+ цель', true)}</Section>
      </div>
    </div>
  );
}
