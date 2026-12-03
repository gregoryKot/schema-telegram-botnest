import { clip, GOAL_CLIP } from '../../../../../shared/src/therapy/conceptGraph/conceptDigestModel';
import { needLook } from '../../../../../shared/src/theme/entityLook';
import type { NeedId } from '../../../../../shared/src/needs/types';
import { SignArt } from '../../art/SignArt';
import { GuideLinkRows } from '../guide/GuideLinkRows';
import { GuideSection } from '../guide/GuideSection';
import { modeGuideLook, schemaGuideLook } from '../guide/guideLook';
import { useGuideTermOpen } from '../guide/guideTermContext';
import type { ClientDetail } from '../clientSheetTypes';
import { cycleSteps, needColumns, topRecords, type ConceptTabId, type NeedEntry, type RecordGroup, type RecordKind, type RecordRef } from './conceptTabModel';
import type { ConceptRecords } from './useConceptRecords';

interface Props {
  detail: ClientDetail; records: ConceptRecords;
  onOpen: (ref: RecordRef) => void;
  onTab: (tab: ConceptTabId) => void;
  /** «Цикл» правится во вкладке «Заметки» — там поле «Как режимы сменяют друг друга». */
  notes: boolean;
}

// «Коротко» — лист справочника про этого клиента: актуальные проблемы лидом, по три схемы и режима строками-переходами
// (тап открывает запись листом), цикл, потребности и цель. Пустой раздел не рисуется.
export function ConceptBriefTab({ detail, records, onOpen, onTab, notes }: Props) {
  const { schemas, modes, graph } = records;
  const values = detail.localConcept;
  const problems = values.currentProblems?.trim() ?? '';
  const goal = clip(values.goals ?? '', GOAL_CLIP);
  const cycle = cycleSteps(graph.sequence);
  const needs = needColumns(graph);
  const column = (kind: RecordKind, title: string, groups: RecordGroup[]) => {
    const count = groups.reduce((n, g) => n + g.items.length, 0);
    if (count === 0) return null;
    return (
      <GuideSection title={title} action={<button type="button" className="ds-link tcp-more" onClick={() => onTab(kind === 'schema' ? 'schemas' : 'modes')}>Все {count}</button>}>
        <GuideLinkRows
          items={topRecords(groups).map((r) => ({ id: r.id, name: r.title, sub: r.sub }))}
          look={kind === 'schema' ? schemaGuideLook : modeGuideLook}
          onOpen={(id) => onOpen({ kind, id })}
        />
      </GuideSection>
    );
  };
  return (
    <div className="tcp-brief" data-export-skip>
      {problems && <p className="tcp-lede">{problems}</p>}
      <div className="tcp-brief-cols">
        {column('schema', 'Схемы', schemas)}
        {column('mode', 'Режимы', modes)}
      </div>
      {cycle.length > 0 && (
        <GuideSection title="Цикл" action={notes ? <button type="button" className="ds-link tcp-more" onClick={() => onTab('notes')}>Изменить</button> : undefined}>
          <ol className="tcp-cycle">{cycle.map((c, i) => <li key={i}>{c}</li>)}</ol>
        </GuideSection>
      )}
      {(needs.blocked.length > 0 || needs.met.length > 0) && (
        <GuideSection title="Потребности">
          <div className="tcp-needs">
            <NeedColumn title="Блокированы" items={needs.blocked} />
            <NeedColumn title="Есть опора" items={needs.met} />
          </div>
        </GuideSection>
      )}
      {goal && (
        <GuideSection title="Цель" text={goal} action={<button type="button" className="ds-link tcp-more" onClick={() => onTab('goals')}>Запрос и цели</button>} />
      )}
    </div>
  );
}

// Колонка потребностей: знак и название; тап открывает лист потребности в справочнике (если он доступен).
function NeedColumn({ title, items }: { title: string; items: NeedEntry[] }) {
  const open = useGuideTermOpen();
  if (items.length === 0) return <div />;
  return (
    <div className="tcp-needs-col">
      <span className="tcp-needs-head">{title}</span>
      {items.map((n) => {
        const inner = <><SignArt sign={needLook(n.id as NeedId).sign} size="row" />{n.name}</>;
        return open
          ? <button key={n.id} type="button" className="tcp-need" onClick={() => open({ kind: 'need', id: n.id })}>{inner}</button>
          : <span key={n.id} className="tcp-need">{inner}</span>;
      })}
    </div>
  );
}
