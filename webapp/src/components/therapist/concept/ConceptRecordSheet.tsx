import { useCallback, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { getNeedData } from '../../../../../shared/src/needs/needData';
import { domainNeedId } from '../../../../../shared/src/schemaTherapy/schemaNeed';
import { getSchemaById } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';
import { ConceptGuideHint } from '../../../../../shared/src/therapy/conceptGraph/ConceptGuideHint';
import { ConceptModeEditor } from '../../../../../shared/src/therapy/conceptGraph/ConceptModeEditor';
import { ConceptSchemaEditor } from '../../../../../shared/src/therapy/conceptGraph/ConceptSchemaEditor';
import { useModeGuide, useSchemaGuide, type ConceptGuideActions } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import { findModeLink } from '../../../../../shared/src/therapy/conceptGraph/modeLinks';
import { findSchemaLink } from '../../../../../shared/src/therapy/conceptGraph/schemaLinks';
import { LineTabs } from '../../LineTabs';
import { SignHero } from '../../paper/SignHero';
import { ConceptFullscreenSheet, type SheetBack } from '../ConceptFullscreenSheet';
import type { ClientDetail } from '../clientSheetTypes';
import { GuideLinkRows } from '../guide/GuideLinkRows';
import { GuideSection } from '../guide/GuideSection';
import { modeGuideLook, schemaGuideLook } from '../guide/guideLook';
import { useGuideTermOpen } from '../guide/guideTermContext';
import { linkedRecords, type RecordRef } from './conceptTabModel';
import type { ConceptRecords } from './useConceptRecords';

interface Props {
  record: RecordRef; detail: ClientDetail; records: ConceptRecords;
  onOpen: (ref: RecordRef) => void; onClose: () => void; guide?: ConceptGuideActions;
}

type Part = 'client' | 'method';
const PARTS = [{ id: 'client' as const, label: 'У клиента' }, { id: 'method' as const, label: 'В методе' }];

// Запись клиента листом справочника (панель справа, на телефоне — весь экран): герой со знаком, вкладки «У клиента»
// (прежний редактор полей записи — тот же путь правки, что у листа «Схема») и «В методе» (что обычно делают в методе).
export function ConceptRecordSheet({ record, detail, records, onOpen, onClose, guide }: Props) {
  const [part, setPart] = useState<Part>('client');
  const backRef = useRef<SheetBack | null>(null);
  const openRef = useGuideTermOpen();
  // Справочник и соседняя запись открываются, когда этот лист уже снят: лист не остаётся в истории и не ложится поверх.
  const leave = useCallback((then: () => void) => (backRef.current ? backRef.current(then) : then()), []);
  const close = useCallback(() => (backRef.current ? backRef.current() : onClose()), [onClose]);
  const { source, handlers, graph } = records;
  const all = [...records.schemas, ...records.modes].flatMap((g) => g.items);
  const item = all.find((r) => r.kind === record.kind && r.id === record.id);
  const schemaCard = graph.schemas.find((c) => c.id === record.id);
  const modeCard = Object.values(graph.lanes).flat().find((c) => c.modeId === record.id);
  if (!item || (record.kind === 'schema' ? !schemaCard : !modeCard)) return null;
  const isSchema = record.kind === 'schema';
  const look = isSchema ? schemaGuideLook(record.id) : modeGuideLook(record.id);
  const linkKind = isSchema ? 'mode' : 'schema';
  const linked = linkedRecords(record, graph).flatMap((id) => all.filter((r) => r.kind === linkKind && r.id === id));
  return (
    <ConceptFullscreenSheet title={item.title} label={isSchema ? 'Схема · у клиента' : 'Режим · у клиента'} column={680} closeLabel="Закрыть" onClose={onClose} backRef={backRef} panel>
      <div className="gd-page tcp-sheet" style={look ? { '--h': look.hue } as CSSProperties : undefined}>
        <div className="gd-hero">
          <h2 className="pp-hero-title">{item.title}</h2>
          {look?.sign && <span className="pp-paper gd-hero-art"><SignHero sign={look.sign} /></span>}
          <p className="pp-hero-text">{isSchema ? schemaLede(record.id, item.group) : item.alias ? `${item.sub} · так режим называет клиент` : item.group}</p>
        </div>
        <div className="gd-tabs">
          <LineTabs tabs={PARTS} value={part} onPick={setPart} label="Разделы записи" look="fill" />
        </div>
        {part === 'client' ? (
          <>
            {isSchema ? (
              <ConceptSchemaEditor card={schemaCard!} link={findSchemaLink(source.schemaLinks, record.id)} onChangeLink={handlers.onChangeSchemaLink} onRemove={handlers.onToggleSchema} onClose={close} guide={guide} scrollOnOpen={false} />
            ) : (
              <ConceptModeEditor
                card={modeCard!} link={findModeLink(source.modeLinks, record.id)} conceptSchemaIds={source.schemaIds} onChangeLink={handlers.onChangeLink}
                onAddSchema={handlers.onAddSchema} onToggleMode={detail.toggleModeId} onClose={close} guide={guide} scrollOnOpen={false}
              />
            )}
            {linked.length > 0 && (
              <GuideSection title={isSchema ? 'Связано · режимы' : 'Связано · схемы'}>
                <GuideLinkRows items={linked.map((r) => ({ id: r.id, name: r.title, sub: r.alias ? r.sub : undefined }))} look={isSchema ? modeGuideLook : schemaGuideLook} onOpen={(id) => leave(() => onOpen({ kind: linkKind, id }))} />
              </GuideSection>
            )}
          </>
        ) : (
          <>
            {isSchema ? <SchemaMethod id={record.id} guide={guide} /> : <ModeMethod id={record.id} guide={guide} />}
            {openRef && <button type="button" className="ds-link tcp-guide-link" onClick={() => leave(() => openRef({ kind: record.kind, id: record.id }))}>Открыть лист в справочнике →</button>}
          </>
        )}
      </div>
    </ConceptFullscreenSheet>
  );
}

// Домен схемы и потребность, которую он фрустрирует, — как подпись героя листа схемы в справочнике.
function schemaLede(id: string, domain: string): string {
  const s = getSchemaById(id);
  const need = s && domainNeedId(s.domainId);
  return need ? `${domain} · потребность: ${getNeedData('ty')[need].name.toLowerCase()}` : domain;
}

function MethodBody({ children, empty }: { children: ReactNode; empty: boolean }) {
  return empty ? <p className="gd-text tcp-quiet">Своего раздела в справочнике у этой записи нет.</p> : <>{children}</>;
}
function SchemaMethod({ id, guide }: { id: string; guide?: ConceptGuideActions }) {
  const view = useSchemaGuide(id);
  if (view === undefined) return null;
  return <MethodBody empty={!view}>{view && <ConceptGuideHint view={view} from={{ kind: 'schema', id }} actions={guide} />}</MethodBody>;
}
function ModeMethod({ id, guide }: { id: string; guide?: ConceptGuideActions }) {
  const view = useModeGuide(id);
  if (view === undefined) return null;
  return <MethodBody empty={!view}>{view && <ConceptGuideHint view={view} from={{ kind: 'mode', id }} actions={guide} />}</MethodBody>;
}
