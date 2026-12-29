import { WindowHead } from './WindowHead';
import { OUTCOME_LOOK } from '../../../shared/src/theme/entityLook';
import { JOIN_DONE_TITLE } from '../../../shared/src/therapy/therapistLinkCopy';

/** Содержимое окна после присоединения к терапевту: кто и что теперь видит. */
export function JoinDoneBody({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <>
      <WindowHead sign={OUTCOME_LOOK.done.sign} title={JOIN_DONE_TITLE} />
      <p className="sk-dialog-text" role="status">{text}</p>
      <div className="sk-dialog-actions">
        <button type="button" className="ds-btn ds-btn--secondary" onClick={onClose}>Закрыть</button>
      </div>
    </>
  );
}
