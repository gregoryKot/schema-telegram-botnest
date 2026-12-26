import { useMemo, useState } from 'react';
import { api } from '../../api';
import { pickForm, useAddressForm } from '../../utils/addressForm';
import { useGuide, type Guide } from '../../../../shared/src/therapy/conceptGraph/guideLoader';
import { PaperAlert } from '../../components/paper/PaperAlert';
import { GuideReferenceList } from './GuideReferenceList';
import { GuideSchemaTable } from './GuideSchemaTable';
import { SchemaViewSwitch, type SchemaView } from './GuideSchemaTableBar';
import { LineTabs } from '../../components/LineTabs';
import { REFERENCE_TABS, buildReference, referenceLayout } from './guideReferenceModel';
import { emptySearchText } from './guideSearchEmpty'; import { useReferenceSearch } from './useReferenceSearch';
import { useReferencePlace } from './guideReferencePlace'; import { GuideStartCard } from './GuideStartCard';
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
  const { tab, group, fresh, setTab, setGroup } = useReferencePlace(ref);
  const [schemaView, setSchemaView] = useState<SchemaView>('list');
  const { client, scope, leave, pickNext } = useReferenceClient(fixedClient);
  const { open, sheets, markCoping } = useReferenceSheets(texts, tr, client, { onLeaveSheet: leave });
  const tabs = REFERENCE_TABS.filter((t) => ref[t.id].length > 0);
  const { query, setQuery, searching, found, top, rest, answer, showAll } = useReferenceSearch(texts, tr, ref);
  const schemaTable = tab === 'schemas' && !searching && schemaView === 'table';
  const pickSchemaView = (v: SchemaView) => {
    if (v === 'table' && schemaView !== 'table') api.trackEvent(CABINET_GUIDE_TABLE_EVENT);
    setSchemaView(v);
  };
  useAddressSheet(ref, open, openAddress);
  useRouteGuideSheet(ref, open, pickNext); // лист из общего поиска (⌘K): состояние маршрута → open
  return scope(
    <div className="gr-column">
      <input
        type="search" value={query} onChange={(e) => setQuery(e.target.value)} maxLength={80}
        placeholder="Найти по названию или тексту" aria-label="Найти в справочнике" className="ds-input ds-input--search"
      />
      {!searching && fresh && !fixedClient && ref.path.length > 0 && <GuideStartCard onStart={() => setTab('path')} />}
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
            highlight={searching ? query : undefined} onOpen={searching ? (item) => { requestFind(query); open(item); } : open}
            openGroup={group} onToggleGroup={setGroup} />)}
      {searching && rest > 0 && <button type="button" className="ds-btn ds-btn--secondary gr-more" onClick={showAll}>Ещё {rest}</button>}
      {sheets}
    </div>
  );
}
