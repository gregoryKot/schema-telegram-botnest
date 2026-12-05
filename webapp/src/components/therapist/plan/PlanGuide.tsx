import { useState, type ReactNode } from 'react';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import { BlankRow } from '../blank/BlankRow'; import { BlankSection } from '../blank/BlankSection';
import { GuideForClientSheet } from '../guide/marks/GuideForClientSheet'; import type { GuideMarkClient } from '../guide/marks/useClientGuideMarks';
import { useGuideClient } from '../guide/guideClientContext';
import { PlanAdviceBlock } from './PlanAdviceBlock'; import type { PlanSourceLink } from './planSource';

interface Props {
  client: GuideMarkClient | undefined;
  items: readonly PlanItem[] | null;
  openSource: (open: NonNullable<PlanSourceLink['open']>) => void;
  onOpenConcept: () => void;
  onChanged: () => void; // справочник закрыт — план перечитывается: из него могли добавить пункты
  extra?: ReactNode; // ещё строки раздела: «Предложить по концептуализации»
}

/** Раздел «Подсказки»: советы (PlanAdviceBlock), «Предложить по концептуализации» (extra) и поиск по справочнику («В план» кладёт пункт клиенту). */
export function PlanGuide({ client, items, openSource, onOpenConcept, onChanged, extra }: Props) {
  const [searching, setSearching] = useState(false);
  const ctx = useGuideClient();
  if (!client && !extra && !ctx) return null;
  return (
    <BlankSection sign="spotlight" title="Подсказки">
      <div className="pl-hints">
        <PlanAdviceBlock items={items} openSource={openSource} onOpenConcept={onOpenConcept} />
        {extra}
        {client && <BlankRow title="Найти в справочнике →" onClick={() => setSearching(true)} />}
      </div>
      {client && searching && <GuideForClientSheet client={client} onClose={() => { setSearching(false); onChanged(); }} />}
    </BlankSection>
  );
}
