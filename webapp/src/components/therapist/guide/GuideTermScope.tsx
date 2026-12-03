import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { AssignPreset } from '../assignTemplates';
import type { ClientDetail } from '../clientSheetTypes';
import { useGuideOpen } from '../concept/useGuideOpen';
import { DetailGuideScope } from './GuideClientScope';
import { GuideTermContext, type GuideTermRef } from './guideTermContext';
import { guideMarkClient } from './marks/useClientGuideMarks';
import { useConceptGuide } from './useConceptGuide';

interface Props {
  detail: ClientDetail; onAssign?: (preset: AssignPreset) => void; onOpenJournal?: () => void;
}

/**
 * Имена сущностей (GuideTerm) во вкладках карточки клиента открывают запись справочника «для клиента»: листы те же, что у
 * «Коротко» концептуализации (useConceptGuide + useGuideOpen). Листы монтируются с первого тапа — до него карточка
 * ничего лишнего не грузит.
 */
export function GuideTermScope({ children, ...props }: Props & { children: ReactNode }) {
  const [target, setTarget] = useState<GuideTermRef | null>(null);
  const open = useCallback((ref: GuideTermRef) => setTarget({ ...ref }), []);
  return (
    <GuideTermContext.Provider value={open}>
      {children}
      {target && <DetailGuideScope detail={props.detail}><TermSheets {...props} target={target} /></DetailGuideScope>}
    </GuideTermContext.Provider>
  );
}

function TermSheets({ detail, onAssign, onOpenJournal, target }: Props & { target: GuideTermRef }) {
  const guide = useConceptGuide({
    onAssign, tasks: detail.clientTasks, onOpenJournal, plan: { clientId: detail.selectedClient?.telegramId }, client: guideMarkClient(detail.selectedClient),
  });
  const { open, sheets } = useGuideOpen(guide.actions, { from: 'card_term', onPlan: guide.planFrom });
  // Новый объект цели на каждый тап: повторный тап по тому же имени открывает лист снова.
  useEffect(() => { open(target.kind, target.id); }, [target]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>{sheets}{guide.sheets}</>;
}
