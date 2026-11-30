import { useState, type ReactNode } from 'react';
import { useTr } from '../../../utils/addressForm';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import { getModeById, getSchemaById } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';
import type { GuideClientContextFrom } from '../../../../../shared/src/share/analyticsCabinetGuide';
import type { ConceptGuideActions } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import { GuideLinkRows } from '../guide/GuideLinkRows';
import { modeGuideLook, schemaGuideLook } from '../guide/guideLook';
import { useGuideClient } from '../guide/guideClientContext';
import { GuideForClientSheet } from '../guide/marks/GuideForClientSheet';
import { concernGuideLook } from '../../../sections/guide/guideReferenceConcerns';
import { ConceptConcernSheet } from './ConceptConcernSheet';
import type { PlanFn } from '../guide/guidePlanAction';

import { guideRows as rows, trackGuideOpen } from './conceptGuideRows';
type Kind = 'mode' | 'schema' | 'concern';

/**
 * Блок «В справочнике» вкладки «Концептуализация», в обоих видах: режимы, схемы и запросы клиента строками, тап — лист справочника
 * в контексте клиента (guide.onOpenMode/onOpenSchema из useConceptGuide; лист запроса — свой, ConceptConcernSheet);
 * `extra` — подпись справа у строки (счётчик плана); последняя — кнопка «Найти в справочнике и добавить» (видна и у пустой концептуализации).
 * `bare` — без заголовка, подсказки и кнопки «Найти…» (вкладка плана: свой заголовок); `onOpenConcern` — лист запроса открывает вызвавший.
 * Клиента или контекста нет — блока нет. Событие guide_client_context_open — какая строка открыта, без клиента и записи.
 */
export function ConceptGuideBlock({ guide, extra, onPlan, from = 'concept', bare, onOpenConcern }: {
  onPlan?: PlanFn; from?: GuideClientContextFrom; bare?: boolean; onOpenConcern?: (id: string) => void;
  guide: Pick<ConceptGuideActions, 'onOpenMode' | 'onOpenSchema' | 'onOpenTechnique'>;
  extra?: (item: { kind: Kind; id: string }) => ReactNode;
}) {
  const ctx = useGuideClient();
  const tr = useTr();
  const texts = useGuide();
  const [all, setAll] = useState(false);
  const [concernId, setConcernId] = useState<string | null>(null);
  if (!ctx) return null;
  const open = (kind: Kind, id: string) => {
    trackGuideOpen(from, kind);
    if (kind === 'mode') guide.onOpenMode(id);
    else if (kind === 'schema') guide.onOpenSchema(id);
    else if (onOpenConcern) onOpenConcern(id);
    else setConcernId(id);
  };
  const openAll = () => {
    trackGuideOpen(from, 'all');
    setAll(true);
  };
  const modes = rows(ctx.modeIds, (id) => getModeById(id)?.name, 'Режим');
  const schemas = rows(ctx.schemaIds, (id) => getSchemaById(id)?.name, 'Схема');
  const names = texts && ctx.concernIds.length > 0 ? new Map(texts.buildConcernGuides(tr).map((c) => [c.id, c.name])) : new Map<string, string>();
  const concerns = rows(ctx.concernIds, (id) => names.get(id), 'Запрос');
  const slot = (kind: Kind) => (extra ? (id: string) => extra({ kind, id }) : undefined);
  return (
    <section aria-label="В справочнике" className="gd-concept-block">
      {!bare && <><h3 className="ds-label gd-label">В справочнике</h3><p className="ds-sub">Что обычно делают с режимами, схемами и запросами этого клиента — по книгам схема-терапии</p></>}
      {modes.length > 0 && <GuideLinkRows items={modes} look={modeGuideLook} onOpen={(id) => open('mode', id)} extra={slot('mode')} />}
      {schemas.length > 0 && <GuideLinkRows items={schemas} look={schemaGuideLook} onOpen={(id) => open('schema', id)} extra={slot('schema')} />}
      {concerns.length > 0 && <GuideLinkRows items={concerns} look={concernGuideLook} onOpen={(id) => open('concern', id)} extra={slot('concern')} />}
      {!bare && <>
        <button type="button" className="ds-btn ds-btn--secondary gd-concept-all" onClick={openAll}>Найти в справочнике и добавить</button>
        <p className="ds-sub">{tr('Открой', 'Откройте')} справочник для клиента {ctx.client.name}: в листе режима, схемы или запроса есть «Добавить в концептуализацию»</p>
      </>}
      {texts && concernId && <ConceptConcernSheet texts={texts} id={concernId} guide={guide} onPlan={onPlan} onClose={() => setConcernId(null)} />}
      {all && <GuideForClientSheet client={ctx.client} onClose={() => setAll(false)} />}
    </section>
  );
}
