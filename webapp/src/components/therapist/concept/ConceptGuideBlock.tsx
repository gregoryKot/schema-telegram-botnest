import type { ReactNode } from 'react';
import { useTr } from '../../../utils/addressForm';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import { getModeById, getSchemaById } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';
import type { GuideClientContextFrom } from '../../../../../shared/src/share/analyticsCabinetGuide';
import type { ConceptGuideActions } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import { GuideLinkRows } from '../guide/GuideLinkRows';
import { modeGuideLook, schemaGuideLook } from '../guide/guideLook';
import { useGuideClient } from '../guide/guideClientContext';
import { concernGuideLook } from '../../../sections/guide/guideReferenceConcerns';
import type { PlanFn } from '../guide/guidePlanAction';
import { guideRows as rows } from './conceptGuideRows';
import { useGuideOpen, type GuideOpenKind as Kind } from './useGuideOpen';

/**
 * Режимы, схемы и запросы клиента строками для вкладки плана («Справочник советует»): тап — лист справочника в контексте клиента
 * (лист запроса открывает вызвавший через `onOpenConcern`, иначе свой); `extra` — подпись справа у строки (счётчик плана).
 * Клиента или контекста нет — блока нет. Событие guide_client_context_open — какая строка открыта, без клиента и записи.
 * `bare` — прежний флаг вызывающего (строки без заголовка — теперь единственный вид), значения не имеет.
 */
export function ConceptGuideBlock({ guide, extra, onPlan, from = 'concept', onOpenConcern }: {
  onPlan?: PlanFn; from?: GuideClientContextFrom; bare?: boolean; onOpenConcern?: (id: string) => void;
  guide: Pick<ConceptGuideActions, 'onOpenMode' | 'onOpenSchema' | 'onOpenTechnique'>;
  extra?: (item: { kind: Kind; id: string }) => ReactNode;
}) {
  const ctx = useGuideClient();
  const tr = useTr();
  const texts = useGuide();
  const { open, sheets } = useGuideOpen(guide, { from, onPlan, onOpenConcern });
  if (!ctx) return null;
  const modes = rows(ctx.modeIds, (id) => getModeById(id)?.name, 'Режим');
  const schemas = rows(ctx.schemaIds, (id) => getSchemaById(id)?.name, 'Схема');
  const names = texts && ctx.concernIds.length > 0 ? new Map(texts.buildConcernGuides(tr).map((c) => [c.id, c.name])) : new Map<string, string>();
  const concerns = rows(ctx.concernIds, (id) => names.get(id), 'Запрос');
  const slot = (kind: Kind) => (extra ? (id: string) => extra({ kind, id }) : undefined);
  return (
    <section aria-label="В справочнике" className="gd-concept-block">
      {modes.length > 0 && <GuideLinkRows items={modes} look={modeGuideLook} onOpen={(id) => open('mode', id)} extra={slot('mode')} />}
      {schemas.length > 0 && <GuideLinkRows items={schemas} look={schemaGuideLook} onOpen={(id) => open('schema', id)} extra={slot('schema')} />}
      {concerns.length > 0 && <GuideLinkRows items={concerns} look={concernGuideLook} onOpen={(id) => open('concern', id)} extra={slot('concern')} />}
      {sheets}
    </section>
  );
}
