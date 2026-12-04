import { useState } from 'react';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import { GuideForClientSheet } from '../guide/marks/GuideForClientSheet';
import type { GuideMarkClient } from '../guide/marks/useClientGuideMarks';
import { PlanAdviceBlock } from './PlanAdviceBlock';
import type { PlanSourceLink } from './planSource';

interface Props {
  client: GuideMarkClient | undefined;
  items: readonly PlanItem[] | null;
  openSource: (open: NonNullable<PlanSourceLink['open']>) => void;
  onOpenConcept: () => void;
  /** Справочник закрыт — план перечитывается: из него могли добавить пункты. */
  onChanged: () => void;
}

/**
 * Справочник на вкладке «План работы»: советы по концептуализации (PlanAdviceBlock) и вход в поиск по всему
 * справочнику — в конце раскрытых советов, без советов — отдельной ссылкой: «В план» из листа кладёт пункт этому клиенту.
 */
export function PlanGuide({ client, items, openSource, onOpenConcept, onChanged }: Props) {
  const [searching, setSearching] = useState(false);
  return (
    <>
      <PlanAdviceBlock
        items={items} openSource={openSource} onOpenConcept={onOpenConcept}
        footer={client && <button type="button" className="ds-link pl-guide-find" onClick={() => setSearching(true)}>Найти в справочнике →</button>}
      />
      {client && searching && <GuideForClientSheet client={client} onClose={() => { setSearching(false); onChanged(); }} />}
    </>
  );
}
