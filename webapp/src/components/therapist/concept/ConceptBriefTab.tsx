import { clip, GOAL_CLIP } from '../../../../../shared/src/therapy/conceptGraph/conceptDigestModel';
import { GuideSection } from '../guide/GuideSection';
import { useGuideTermOpen } from '../guide/guideTermContext';
import type { ClientDetail } from '../clientSheetTypes';
import { cycleSteps, needColumns, type ConceptTabId, type NeedEntry, type RecordRef } from './conceptTabModel';
import { cycleCards } from './conceptCycleModel';
import { ConceptCycle } from './ConceptCycle';
import { ConceptBriefFold } from './ConceptBriefFold';
import type { ConceptRecords } from './useConceptRecords';

interface Props {
  detail: ClientDetail; records: ConceptRecords;
  onOpen: (ref: RecordRef) => void;
  onTab: (tab: ConceptTabId) => void;
  /** «Цикл» правится во вкладке «Заметки» — там поле «Как режимы сменяют друг друга». */
  notes: boolean;
}

const LEAD_CLIP = 220;

// «Коротко» в одном акценте: запрос крупно и цель тихо, цикл плашками (единственный цвет вкладки), потребности
// двумя колонками, схемы и режимы — свёрнутыми строками. Пустой раздел не рисуется.
export function ConceptBriefTab({ detail, records, onOpen, onTab, notes }: Props) {
  const { schemas, modes, graph } = records;
  const values = detail.localConcept;
  const problems = clip(values.currentProblems?.trim() ?? '', LEAD_CLIP);
  const goal = clip(values.goals ?? '', GOAL_CLIP);
  const cycle = cycleCards(cycleSteps(graph.sequence), schemas, modes);
  const needs = needColumns(graph);
  const more = (label: string, tab: ConceptTabId) => <button type="button" className="ds-link tcp-more" onClick={() => onTab(tab)}>{label}</button>;
  return (
    <div className="tcp-brief" data-export-skip>
      {(problems || goal) && (
        <GuideSection title={problems ? 'Запрос' : 'Цель'} action={more('Запрос и цели', 'goals')}>
          {problems && <p className="tcp-lede">{problems}</p>}
          {goal && <p className="tcp-goal">{problems && <>Цель — </>}<b>{goal}</b></p>}
        </GuideSection>
      )}
      {cycle.length > 0 && (
        <GuideSection title="Цикл" action={notes ? more('Изменить', 'notes') : undefined}>
          <ConceptCycle cards={cycle} onOpen={onOpen} />
        </GuideSection>
      )}
      {(needs.blocked.length > 0 || needs.met.length > 0) && (
        <section className="tcp-needs" aria-label="Потребности">
          <NeedColumn title="Потребности · блокированы" items={needs.blocked} />
          <NeedColumn title="Есть опора" items={needs.met} />
        </section>
      )}
      <div className="tcp-folds">
        <ConceptBriefFold kind="schema" groups={schemas} onOpen={onOpen} />
        <ConceptBriefFold kind="mode" groups={modes} onOpen={onOpen} />
      </div>
    </div>
  );
}

// Колонка потребностей: тихая точка и serif-название; тап открывает лист потребности в справочнике (если он доступен).
function NeedColumn({ title, items }: { title: string; items: NeedEntry[] }) {
  const open = useGuideTermOpen();
  if (items.length === 0) return null;
  return (
    <div className="tcp-needs-col">
      <h3 className="ds-label tcp-needs-head">{title}</h3>
      <ul className="tcp-needs-list">
        {items.map((n) => {
          const inner = <><span className="tcp-need-dot" aria-hidden="true" />{n.name}</>;
          return (
            <li key={n.id}>
              {open
                ? <button type="button" className="tcp-need" onClick={() => open({ kind: 'need', id: n.id })}>{inner}</button>
                : <span className="tcp-need">{inner}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
