import { useMemo, useState } from 'react';
import type { UserId } from '../../../../api';
import type { TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import { buildPathTemplates } from '../../../../../../shared/src/therapy/path/templates';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import { useTr } from '../../../../utils/addressForm';
import { PathDraftSheet } from './PathDraftSheet';
import type { DraftRow } from './pathDraftView';

export interface PathDraftLink {
  clientId: UserId;
  modeIds: readonly string[];
  schemaIds: readonly string[];
  onOpen: (open: DraftRow['open']) => void;
  onOpenConcept: () => void;
  onAdded: () => void;
}

/** «Предложить по концептуализации» в правой колонке — строкой-свёрткой; тап открывает лист предложений поверх вкладки. */
export function PathDraftEntry({ draft, path, items }: { draft: PathDraftLink; path: TherapyPath; items: PlanItem[] }) {
  const tr = useTr();
  const templates = useMemo(() => buildPathTemplates(tr), [tr]);
  const [open, setOpen] = useState(false);
  return (
    <div className="tcp-fold">
      <button type="button" className="ds-list-row ds-list-row--hover tcp-fold-head" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span className="tcp-fold-label"><span className="tcp-fold-title">Предложить по концептуализации</span></span>
        <span className="ds-chev pl-fold-go" aria-hidden />
      </button>
      {open && (
        <PathDraftSheet
          {...draft} path={path} items={items}
          template={templates.find((t) => t.id === path.templateId) ?? null}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
