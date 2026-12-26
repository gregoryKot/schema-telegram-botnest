import { useMemo, useState } from 'react';
import { api } from '../../api';
import { pickForm, useAddressForm } from '../../utils/addressForm';
import { useGuide, type Guide } from '../../../../shared/src/therapy/conceptGraph/guideLoader';
import { PaperAlert } from '../../components/paper/PaperAlert';
import { GuideReferenceList } from './GuideReferenceList';
import { GuideSchemaTable } from './GuideSchemaTable';
import { SchemaViewSwitch, type SchemaView } from './GuideSchemaTableBar';
import { LineTabs } from '../../components/LineTabs';
import { REFERENCE_TABS, buildReference, referenceLayout, type ReferenceTab } from './guideReferenceModel';
import { searchReference } from './guideReferenceSearch'; import { topOfSearch } from './guideSearchTop'; import { emptySearchText } from './guideSearchEmpty';
import { buildReferenceBody } from './guideReferenceBody';
import { buildAnswerSources, referenceAnswer } from './guideReferenceAnswer';
import { GuideAnswerCard } from './GuideAnswerCard';
import { GuideReferenceSkeleton } from './GuideReferenceSkeleton';
import { useRouteGuideSheet } from './guideSheetRoute'; import { requestFind } from '../../components/findInPage/findRequest';
import { useAddressSheet } from './guideAddressSheet';
import { useReferenceSheets } from './useReferenceSheets';
import { useReferenceClient } from './useReferenceClient';
import type { GuideMarkClient } from '../../components/therapist/guide/marks/useClientGuideMarks';
import { CABINET_GUIDE_TABLE_EVENT } from '../../../../shared/src/share/analyticsCabinetGuide';
/**
 * Тело «Справочника»: пока чанк текстов грузится — силуэт списка, не
 * загрузился — лист соломы (PaperAlert) и «Повторить» (родитель монтирует тело заново).
 */
export function GuideReference({ onRetry, client, openAddress }: {
  onRetry: () => void;
  /** Справочник из карточки клиента: «Про клиента» сразу ему, без выбора. */
  client?: GuideMarkClient;
  /** Адрес раздела (`kind:id/path`): лист открывается сразу, один раз. */
  openAddress?: string;
}) {
  const texts = useGuide();
  if (texts === undefined) return <GuideReferenceSkeleton />;
  if (texts === null) {
    return <PaperAlert sign="layers" title="Справочник не загрузился. Обычно помогает ещё одна попытка" onRetry={onRetry} />;
  }
  return <GuideReferenceLoaded texts={texts} client={client} openAddress={openAddress} />;
}

/**
 * Поиск по названиям и текстам листов, вкладки разделов на линии (LineTabs; у «Схем» справа — вид)
 * и список: вкладка — карточки групп, тап раскрывает её записи на месте (смена вкладки сворачивает). Пустой раздел в переключатель не попадает. Листы — useReferenceSheets.
 */
function GuideReferenceLoaded({ texts, client: fixedClient, openAddress }: { texts: Guide; client?: GuideMarkClient; openAddress?: string }) {
  const form = useAddressForm();
  const tr = useMemo(() => (ty: string, vy: string) => pickForm(form, ty, vy), [form]);
  const ref = useMemo(() => buildReference(texts, tr), [texts, tr]);
  const schemaGuides = useMemo(() => texts.buildSchemaDomainGuides(tr), [texts, tr]);
  const [tab, setTab] = useState<ReferenceTab>('modes');
  const [query, setQuery] = useState(''); const [schemaView, setSchemaView] = useState<SchemaView>('list');
  const { client, scope, leave } = useReferenceClient(fixedClient);
  const { open, sheets, markCoping } = useReferenceSheets(texts, tr, client, { onLeaveSheet: leave });
  const tabs = REFERENCE_TABS.filter((t) => ref[t.id].length > 0);
  const body = useMemo(() => buildReferenceBody(texts, tr), [texts, tr]);
  const found = useMemo(() => searchReference(ref, query, body), [ref, query, body]);
  const [allFor, setAllFor] = useState(''); // запрос, для которого раскрыли «Ещё»; новый запрос снова показывает первые
  const { groups: top, rest } = useMemo(() => topOfSearch(found, allFor === query ? Infinity : undefined), [found, allFor, query]);
  const sources = useMemo(() => buildAnswerSources(texts, tr), [texts, tr]);
  const answer = useMemo(() => referenceAnswer(ref, sources, query), [ref, sources, query]);
  const searching = query.trim() !== '';
  const schemaTable = tab === 'schemas' && !searching && schemaView === 'table';
  const pickSchemaView = (v: SchemaView) => {
    if (v === 'table' && schemaView !== 'table') api.trackEvent(CABINET_GUIDE_TABLE_EVENT);
    setSchemaView(v);
  };
  useAddressSheet(ref, open, openAddress);
  useRouteGuideSheet(ref, open); // лист из общего поиска (⌘K): состояние маршрута → open
  return scope(
    <div className="gr-column">
      <input
        type="search" value={query} onChange={(e) => setQuery(e.target.value)} maxLength={80}
        placeholder="Найти по названию или тексту" aria-label="Найти в справочнике" className="ds-input ds-input--search"
      />
      {!searching && (
        <LineTabs
          tabs={tabs} value={tab} onPick={setTab} label="Разделы справочника" look="scroll"
          aside={tab === 'schemas' ? <SchemaViewSwitch view={schemaView} onPick={pickSchemaView} /> : undefined}
        />
      )}
      {answer && <GuideAnswerCard answer={answer} onOpen={open} />}
      {schemaTable && <GuideSchemaTable groups={ref.schemas} guides={schemaGuides} onOpen={open} onMark={markCoping} />}
      {!schemaTable && (searching && found.length === 0
        ? <p className="ds-empty">{emptySearchText(query, tr)}</p>
        : <GuideReferenceList key={searching ? 'search' : tab} groups={searching ? top : ref[tab]} layout={referenceLayout(tab, searching)}
            highlight={searching ? query : undefined} onOpen={searching ? (item) => { requestFind(query); open(item); } : open} />)}
      {searching && rest > 0 && <button type="button" className="ds-btn ds-btn--secondary gr-more" onClick={() => setAllFor(query)}>Ещё {rest}</button>}
      {sheets}
    </div>
  );
}
