import type { TherapistNote } from '../../api';
import { planNamesOf } from './sessionPlanNames';
import { SessionWorkList } from './SessionWorkList';
import type { NamedMode } from './useCustomModeNames';

/** Под текстом записи: «Что делали» и «Из плана» (названия отмеченных пунктов; удалённые пропущены). С `onOpenPlan` строка — переход во вкладку «План работы». */
export function SessionNoteExtras({ note, customModes, planTitles, onOpenPlan }: { note: TherapistNote; customModes?: NamedMode[]; planTitles?: ReadonlyMap<number, string>; onOpenPlan?: () => void }) {
  const names = planTitles ? planNamesOf(note.planItemIds, planTitles) : [];
  return (
    <>
      <SessionWorkList work={note.work} customModes={customModes} />
      {names.length > 0 && (onOpenPlan
        ? <button type="button" className="ds-link tb-meta spb-note" style={{ minHeight: 44, textAlign: 'left' }} aria-label={`Из плана: ${names.join(', ')}. Открыть «План работы»`} onClick={onOpenPlan}>Из плана: {names.join(', ')} →</button>
        : <div className="tb-meta spb-note">Из плана: {names.join(', ')}</div>)}
    </>
  );
}
