import { SCHEMA_DOMAINS, getModeById } from '../../../schemaTherapyData';
import { fmtDate } from '../../../utils/format';
import { PLAN_RUBRIC_LABEL } from '../../../../../shared/src/therapy/plan/planItem';
import type { ReactNode } from 'react';
import type { FormerData } from './useFormerClientData';

const schemaName = (id: string) => SCHEMA_DOMAINS.flatMap((d) => d.schemas).find((s) => s.id === id)?.name ?? id;
const modeName = (id: string) => getModeById(id)?.name ?? id;

const CONCEPT_FIELDS = [
  ['earlyExperience', 'Ранний опыт'], ['unmetNeeds', 'Непрожитые потребности'], ['triggers', 'Триггеры'],
  ['copingStyles', 'Стили совладания'], ['goals', 'Цели'], ['currentProblems', 'Текущие трудности'], ['modeTransitions', 'Переходы между режимами'],
] as const;

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="fc-sec"><h3 className="fc-sec-title">{title}</h3>{children}</section>
);
// Разделы записей терапевта о бывшем клиенте: простой просмотр, без форм и кнопок записи.
// Пустой раздел не выводится; нет ни одного — одна строка-пояснение.
export function FormerSections({ data }: { data: FormerData }) {
  const { notes, concept, maps, plan, path } = data;
  const conceptRows = concept ? CONCEPT_FIELDS.filter(([k]) => concept[k]?.trim()) : [];
  const hasConcept = !!concept && concept.schemaIds.length + concept.modeIds.length + conceptRows.length > 0;
  const hasPath = !!path && path.phases.length > 0;
  if (notes.notes.length + maps.length + plan.length === 0 && !hasConcept && !hasPath) {
    return <p className="fc-empty">Записей по этому клиенту нет</p>;
  }
  return (
    <>
      {notes.notes.length > 0 && (
        <Section title="Заметки сессий">
          {notes.notes.map((n) => (
            <article key={n.id} className="fc-item"><div className="fc-meta">{fmtDate(n.date)}</div><p className="fc-text">{n.text}</p></article>
          ))}
        </Section>
      )}
      {hasConcept && concept && (
        <Section title="Концептуализация">
          {concept.schemaIds.length > 0 && <p className="fc-text"><b>Схемы:</b> {concept.schemaIds.map(schemaName).join(', ')}</p>}
          {concept.modeIds.length > 0 && <p className="fc-text"><b>Режимы:</b> {concept.modeIds.map(modeName).join(', ')}</p>}
          {conceptRows.map(([k, label]) => <p key={k} className="fc-text"><b>{label}:</b> {concept[k]}</p>)}
        </Section>
      )}
      {maps.length > 0 && (
        <Section title="Карты режимов"><ul className="fc-ul">{maps.map((m) => <li key={m.id}>{m.title}</li>)}</ul></Section>
      )}
      {plan.length > 0 && (
        <Section title="План работы">
          <ul className="fc-ul">{plan.map((p) => <li key={p.id}>{p.text} <span className="fc-meta">{PLAN_RUBRIC_LABEL[p.rubric]}</span></li>)}</ul>
        </Section>
      )}
      {path && hasPath && <Section title="Путь терапии"><ol className="fc-ul">{path.phases.map((ph) => <li key={ph.id}>{ph.name}{ph.goal ? ` — ${ph.goal}` : ''}</li>)}</ol></Section>}
    </>
  );
}
