import '../../../styles/therapist-concept.css';
import type { ReactNode } from 'react';
import { PlanLayoutSwitch, type PlanLayout } from './PlanLayoutSwitch';
import { PathRemove } from './path/PathRemove';
import { PathStartEdit } from './path/PathStartEdit';
import { PathShownToggle } from './path/PathShownToggle';
import type { PathState } from './path/usePath';

interface Props {
  /** Переключатель раскладки; null — план пуст, переключать нечего. */
  layout: { value: PlanLayout; onChange: (v: PlanLayout) => void } | null;
  /** Путь в раскладке «По фазам»: статус пути слева и «⋯» с «Удалить путь»; null — без них. */
  path: PathState | null; offline?: boolean; // офлайн-клиент: показывать путь некому
  onPathRemoved: () => void;
  onRemoveOpen: (open: boolean) => void;
  /** «Печать» пути: рядом с «⋯», есть только при пути. */
  print?: ReactNode;
}

/** Тихая строка вместо шапки вкладки (как у «Концептуализации»): слева статус пути, справа «По фазам · По каналам» и «⋯». */
export function PlanStatusLine({ layout, path, offline = false, onPathRemoved, onRemoveOpen, print }: Props) {
  const current = path?.path ?? null;
  if (!layout && !current) return null;
  return (
    <div className="tcp-status-line pl-status-line">
      <span className="tcp-status-info">
        {path && current && <PathStartEdit startDate={current.startDate} phases={current.phases} busy={path.busy} onSave={path.setStartDate} />}
        {path && current && <PathShownToggle path={current} offline={offline} busy={path.busy} onToggle={(shown) => void path.setShown(shown)} />}
      </span>
      <div className="tcp-head-actions">
        {layout && <PlanLayoutSwitch value={layout.value} onChange={layout.onChange} />}
        {path && current && print}
        {path && current && <PathRemove path={path} onRemoved={onPathRemoved} onOpenChange={onRemoveOpen} />}
      </div>
    </div>
  );
}
