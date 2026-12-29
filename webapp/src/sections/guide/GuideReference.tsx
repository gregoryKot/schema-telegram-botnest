import { useMemo, useState } from 'react';
import { api } from '../../api';
import { pickForm, useAddressForm } from '../../utils/addressForm';
import { useGuide, type Guide } from '../../../../shared/src/therapy/conceptGraph/guideLoader';
import { PaperAlert } from '../../components/paper/PaperAlert';
import { GuideReferenceList } from './GuideReferenceList';
import { GuideSchemaTable } from './GuideSchemaTable';
import { SchemaViewSwitch, type SchemaView } from './GuideSchemaTableBar';
import { LineTabs } from '../../components/LineTabs';
import { buildReference, referenceLayout, type ReferenceTab } from './guideReferenceModel';
import { useGuideSearch } from './useGuideSearch'; import { emptySearchText } from './guideSearchEmpty';
import { GUIDE_TABS, useGuideView, type GuideView } from './useGuideView';
import { GuidePrepTiles } from './GuidePrepTiles';
import { GuideAnswerCard } from './GuideAnswerCard';
import { GuideReferenceSkeleton } from './GuideReferenceSkeleton';
import { useRouteGuideSheet } from './guideSheetRoute'; import { requestFind } from '../../components/findInPage/findRequest';
import { useAddressSheet } from './guideAddressSheet';
import { useReferenceSheets } from './useReferenceSheets';
import { useReferenceClient } from './useReferenceClient';
import type { GuideMarkClient } from '../../components/therapist/guide/marks/useClientGuideMarks';
import { CABINET_GUIDE_TABLE_EVENT } from '../../../../shared/src/share/analyticsCabinetGuide';
import { SearchEmpty } from '../../components/art/PaperEmpty';
/**
 * Тело «Справочника»: пока чанк текстов грузится — силуэт списка, не
 * загрузился — плашка сбоя (PaperAlert) и «Повторить» (родитель монтирует тело заново).
 */
export function GuideReference({ onRetry, client, openAddress, home = false }: {
  onRetry: () => void;
  /** Страница кабинета: открывается на «Перед сессией», вкладка и группа помнятся; панель из карточки — с «Режимов». */
  home?: boolean;
  /** Справочник из карточки клиента: «Про клиента» сразу ему, без выбора. */
  client?: GuideMarkClient;
  /** Адрес раздела (`kind:id/path`): лист открывается сразу, один раз. */
  openAddress?: string;
}) {
  const texts = useGuide();
  const place = useGuideView(home ? 'prep' : 'modes', home);
  if (texts === undefined) return <GuideReferenceSkeleton home={home} />;
  if (texts === null) {
    return <PaperAlert sign="layers" title="Справочник не загрузился. Обычно помогает ещё одна попытка" onRetry={onRetry} />;
  }
  return <GuideReferenceLoaded texts={texts} client={client} openAddress={openAddress} view={place} />;
}

/**
 * Поиск по названиям и текстам листов, вкладки разделов на линии (LineTabs; у «Схем» справа — вид)
 * и тело вкладки: «Перед сессией» — плитки, остальные — карточки групп, тап раскрывает записи на месте. Пустой раздел в переключатель не попадает. Листы — useReferenceSheets.
 */
function GuideReferenceLoaded({ texts, client: fixedClient, openAddress, view }: { texts: Guide; client?: GuideMarkClient; openAddress?: string; view: GuideView }) {
  const form = useAddressForm();
  const tr = useMemo(() => (ty: string, vy: string) => pickForm(form, ty, vy), [form]);
  const ref = useMemo(() => buildReference(texts, tr), [texts, tr]);
  const schemaGuides = useMemo(() => texts.buildSchemaDomainGuides(tr), [texts, tr]);
  const { tab, openKey, pickTab, toggleGroup } = view;
  const [schemaView, setSchemaView] = useState<SchemaView>('list');
  const { client, scope, leave, pickNext } = useReferenceClient(fixedClient);
  const { open, sheets, markCoping } = useReferenceSheets(texts, tr, client, { onLeaveSheet: leave });
  const tabs = GUIDE_TABS.filter((t) => t.id === 'prep' || ref[t.id].length > 0);
  const { query, setQuery, searching, found, top, rest, answer, showAll } = useGuideSearch(ref, texts, tr);
  const tiles = tab === 'prep' && !searching;
  const section: ReferenceTab = tab === 'prep' ? 'modes' : tab; // список и поиск: у плиток своей вкладки в данных нет
  const schemaTable = tab === 'schemas' && !searching && schemaView === 'table';
  const pickSchemaView = (v: SchemaView) => {
    if (v === 'table' && schemaView !== 'table') api.trackEvent(CABINET_GUIDE_TABLE_EVENT);
    setSchemaView(v);
  };
  useAddressSheet(ref, open, openAddress);
  useRouteGuideSheet(ref, open, pickNext); // лист из общего поиска (⌘K): состояние маршрута → open
  return scope(
    <div className="gr-column gr-ref">
      <input
        type="search" value={query} onChange={(e) => setQuery(e.target.value)} maxLength={80} aria-label="Найти в справочнике"
        placeholder={tab === 'prep' ? 'Другая ситуация: опаздывает, болтает…' : 'Найти по названию или тексту'} className="ds-input ds-input--search gr-search"
      />
      {!searching && (
        <LineTabs
          tabs={tabs} value={tab} onPick={pickTab} label="Разделы справочника" look="scroll"
          aside={tab === 'schemas' ? <SchemaViewSwitch view={schemaView} onPick={pickSchemaView} /> : undefined}
        />
      )}
      {answer && <GuideAnswerCard answer={answer} onOpen={open} />}
      {schemaTable && <GuideSchemaTable groups={ref.schemas} guides={schemaGuides} onOpen={open} onMark={markCoping} />}
      {tiles && <GuidePrepTiles data={ref} onOpen={open} />}
      {!schemaTable && !tiles && (searching && found.length === 0
        ? <SearchEmpty title={emptySearchText(query, tr)} />
        : <GuideReferenceList key={searching ? 'search' : tab} groups={searching ? top : ref[section]} layout={referenceLayout(section, searching)}
            openKey={openKey} onToggle={toggleGroup} highlight={searching ? query : undefined} onOpen={searching ? (item) => { requestFind(query); open(item); } : open} />)}
      {searching && rest > 0 && <button type="button" className="ds-btn ds-btn--secondary gr-more" onClick={showAll}>Ещё {rest}</button>}
      {sheets}
    </div>
  );
}
