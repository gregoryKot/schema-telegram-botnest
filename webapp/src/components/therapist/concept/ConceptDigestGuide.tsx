import { useTr } from '../../../utils/addressForm';
import { ConceptDigest } from '../../../../../shared/src/therapy/conceptGraph/ConceptDigest';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import type { DigestItem, DigestRow } from '../../../../../shared/src/therapy/conceptGraph/conceptDigestModel';
import type { ConceptGuideActions } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import { concernGuideLook } from '../../../sections/guide/guideReferenceConcerns';
import { useGuideClient } from '../guide/guideClientContext';
import type { PlanFn } from '../guide/guidePlanAction';
import type { ReactNode } from 'react';
import { useGuideOpen } from './useGuideOpen';

/**
 * «Коротко» вкладки «Концептуализация» со ссылками в справочник: тап по схеме, режиму или запросу открывает его лист
 * (тот же путь и то же событие, что у строк плана). Весь справочник — в меню кабинета. Без клиента — обычная сводка.
 * `aside` и `footer` — счётчик и «с чего начать» вида «Поля» (ConceptFieldsGuide).
 */
export function ConceptDigestGuide({ rows, guide, onPlan, aside, footer }: {
  rows: DigestRow[]; onPlan?: PlanFn; aside?: ReactNode; footer?: ReactNode;
  guide: Pick<ConceptGuideActions, 'onOpenMode' | 'onOpenSchema' | 'onOpenTechnique'>;
}) {
  const ctx = useGuideClient();
  const tr = useTr();
  const texts = useGuide();
  const { open, sheets } = useGuideOpen(guide, { onPlan });
  if (!ctx) return <ConceptDigest rows={rows} aside={aside} footer={footer} />;
  const names = texts && ctx.concernIds.length > 0 ? new Map(texts.buildConcernGuides(tr).map((c) => [c.id, c.name])) : new Map<string, string>();
  const items = ctx.concernIds.flatMap((id): DigestItem[] => {
    const text = names.get(id);
    return text ? [{ text, ref: { kind: 'concern', id }, ...concernGuideLook(id) }] : [];
  });
  const all = items.length > 0 ? [...rows, { key: 'concerns', label: 'Запросы', kind: 'chips', items, text: '' } satisfies DigestRow] : rows;
  return (
    <>
      <ConceptDigest rows={all} aside={aside} footer={footer} onOpen={(r) => open(r.kind, r.id)} />
      {sheets}
    </>
  );
}
