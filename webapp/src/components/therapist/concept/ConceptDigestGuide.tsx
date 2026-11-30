import { useTr } from '../../../utils/addressForm';
import { ConceptDigest } from '../../../../../shared/src/therapy/conceptGraph/ConceptDigest';
import { ConceptMark } from '../../../../../shared/src/therapy/conceptGraph/conceptPaper';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { DigestItem, DigestRow } from '../../../../../shared/src/therapy/conceptGraph/conceptDigestModel';
import type { ConceptGuideActions } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import { concernGuideLook } from '../../../sections/guide/guideReferenceConcerns';
import { useGuideClient } from '../guide/guideClientContext';
import type { PlanFn } from '../guide/guidePlanAction';
import { useGuideOpen } from './useGuideOpen';

/**
 * «Коротко» вкладки «Концептуализация» со ссылками в справочник: тап по схеме, режиму или запросу открывает его лист
 * (тот же путь и то же событие, что у строк плана), между заголовком и строками — «Весь справочник для клиента». Без клиента — обычная сводка.
 */
export function ConceptDigestGuide({ rows, guide, onPlan }: {
  rows: DigestRow[]; onPlan?: PlanFn;
  guide: Pick<ConceptGuideActions, 'onOpenMode' | 'onOpenSchema' | 'onOpenTechnique'>;
}) {
  const ctx = useGuideClient();
  const tr = useTr();
  const texts = useGuide();
  const { open, openAll, sheets } = useGuideOpen(guide, { onPlan });
  if (!ctx) return <ConceptDigest rows={rows} />;
  const names = texts && ctx.concernIds.length > 0 ? new Map(texts.buildConcernGuides(tr).map((c) => [c.id, c.name])) : new Map<string, string>();
  const items = ctx.concernIds.flatMap((id): DigestItem[] => {
    const text = names.get(id);
    return text ? [{ text, ref: { kind: 'concern', id }, ...concernGuideLook(id) }] : [];
  });
  const all = items.length > 0 ? [...rows, { key: 'concerns', label: 'Запросы', kind: 'chips', items, text: '' } satisfies DigestRow] : rows;
  const lead = (
    <div className="cg-guide-lead">
      <button type="button" className="cg-guide-all" onClick={openAll}>
        Весь справочник для клиента: {ctx.client.name}{'\u2060'} <ConceptMark kind="arrow" />
      </button>
      <p className="ds-sub">По названию ниже — что с этим делают, по книгам схема-терапии</p>
    </div>
  );
  return (
    <>
      {all.length > 0 ? <ConceptDigest rows={all} lead={lead} onOpen={(r) => open(r.kind, r.id)} /> : lead}
      {sheets}
    </>
  );
}
