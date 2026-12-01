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
const Empty = () => <p className="fc-empty">—</p>;

// Разделы записей терапевта о бывшем клиенте: простой просмотр, без форм и кнопок записи.
export function FormerSections({ data }: { data: FormerData }) {
  const { notes, concept, maps, plan, path } = data;
  const conceptRows = concept ? CONCEPT_FIELDS.filter(([k]) => concept[k]?.trim()) : [];
  return (
    <>
      <Section title="Заметки сессий">
        {notes.notes.length === 0 ? <Empty /> : notes.notes.map((n) => (
          <article key={n.id} className="fc-item"><div className="fc-meta">{fmtDate(n.date)}</div><p className="fc-text">{n.text}</p></article>
        ))}
      </Section>
      <Section title="Концептуализация">
        {!concept ? <Empty /> : <>
          {concept.schemaIds.length > 0 && <p className="fc-text"><b>Схемы:</b> {concept.schemaIds.map(schemaName).join(', ')}</p>}
          {concept.modeIds.length > 0 && <p className="fc-text"><b>Режимы:</b> {concept.modeIds.map(modeName).join(', ')}</p>}
          {conceptRows.map(([k, label]) => <p key={k} className="fc-text"><b>{label}:</b> {concept[k]}</p>)}
          {concept.schemaIds.length + concept.modeIds.length + conceptRows.length === 0 && <Empty />}
        </>}
      </Section>
      <Section title="Карты режимов">
        {maps.length === 0 ? <Empty /> : <ul className="fc-ul">{maps.map((m) => <li key={m.id}>{m.title}</li>)}</ul>}
      </Section>
      <Section title="План работы">
        {plan.length === 0 ? <Empty /> : <ul className="fc-ul">{plan.map((p) => <li key={p.id}>{p.text} <span className="fc-meta">{PLAN_RUBRIC_LABEL[p.rubric]}</span></li>)}</ul>}
      </Section>
      <Section title="Путь терапии">
        {!path ? <Empty /> : <ol className="fc-ul">{path.phases.map((ph) => <li key={ph.id}>{ph.name}{ph.goal ? ` — ${ph.goal}` : ''}</li>)}</ol>}
      </Section>
    </>
  );
}
