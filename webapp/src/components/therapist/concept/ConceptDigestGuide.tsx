import { useTr } from '../../../utils/addressForm';
import { ConceptDigest } from '../../../../../shared/src/therapy/conceptGraph/ConceptDigest';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { DigestItem, DigestRow } from '../../../../../shared/src/therapy/conceptGraph/conceptDigestModel';
import type { ConceptGuideActions } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import { concernGuideLook } from '../../../sections/guide/guideReferenceConcerns';
import { useGuideClient } from '../guide/guideClientContext';
import type { PlanFn } from '../guide/guidePlanAction';
import { useGuideOpen } from './useGuideOpen';

/**
 * «Коротко» вкладки «Концептуализация»: тап по схеме или режиму ведёт к записи клиента (`onOpenRecord`: раскрыть строку
 * или редактор узла), справочник — явной ссылкой в этой записи. Запрос открывает лист справочника (то же событие, что у плана).
 * Без клиента — обычная сводка.
 */
export function ConceptDigestGuide({ rows, guide, onPlan, onOpenRecord }: {
  rows: DigestRow[]; onPlan?: PlanFn; onOpenRecord?: (kind: 'schema' | 'mode', id: string) => void;
  guide: Pick<ConceptGuideActions, 'onOpenMode' | 'onOpenSchema' | 'onOpenTechnique'>;
}) {
  const ctx = useGuideClient();
  const tr = useTr();
  const texts = useGuide();
  const { open, sheets } = useGuideOpen(guide, { onPlan });
  if (!ctx) return <ConceptDigest rows={rows} />;
  const names = texts && ctx.concernIds.length > 0 ? new Map(texts.buildConcernGuides(tr).map((c) => [c.id, c.name])) : new Map<string, string>();
  const items = ctx.concernIds.flatMap((id): DigestItem[] => {
    const text = names.get(id);
    return text ? [{ text, ref: { kind: 'concern', id }, ...concernGuideLook(id) }] : [];
  });
  const all = items.length > 0 ? [...rows, { key: 'concerns', label: 'Запросы', kind: 'chips', items, text: '' } satisfies DigestRow] : rows;
  return (
    <>
      <ConceptDigest rows={all} onOpen={(r) => (onOpenRecord && (r.kind === 'schema' || r.kind === 'mode') ? onOpenRecord(r.kind, r.id) : open(r.kind, r.id))} />
      {sheets}
    </>
  );
}
