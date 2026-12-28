import { api } from '../../api';
import { useTr } from '../../utils/addressForm';
import { NEED_NAMES } from '../../../../shared/src/needs/needNames';
import { CASE_NEED_TRACKER_EVENT } from '../../../../shared/src/share/analytics';
import { TertiaryLink } from './caseLinks';

/** Мост из разбора в трекер на выбранной потребности; нет потребности или входа — нет моста. `note` — что ещё сделает тап. */
export function CaseNeedBridge({ needId, onOpenTracker, note }: { needId: string; onOpenTracker?: (needId: string) => void; note?: string }) {
  const tr = useTr();
  const name = NEED_NAMES[needId];
  if (!name || !onOpenTracker) return null;
  const open = () => {
    api.trackEvent(CASE_NEED_TRACKER_EVENT, { needId });
    onOpenTracker(needId);
  };
  return (
    <>
      <TertiaryLink
        label={`${tr('Отметь', 'Отметьте')} в трекере: ${name}`}
        onClick={open}
      />
      {note && <p className="cq-res-note">{note}</p>}
    </>
  );
}
