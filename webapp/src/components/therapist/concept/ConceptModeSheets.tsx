import { Disclosure, DS_FOLD } from '../../../../../shared/src/components/Disclosure';
import { ConceptModeGroups } from './ConceptModeGroups';
import { splitSheets } from './splitSheets';
import type { ModeSheet } from './conceptBlankModel';
import type { RecordRef } from './conceptTabModel';

/** Столько режимов видно сразу, остальные — под «Ещё N». */
export const MODES_SHOWN = 6;

// Группа без режимов не рисуется.
export function ConceptModeSheets({ sheets, onOpen }: { sheets: ModeSheet[]; onOpen: (ref: RecordRef) => void }) {
  const { head, rest, hidden } = splitSheets(sheets, MODES_SHOWN);
  return (
    <>
      <ConceptModeGroups sheets={head} onOpen={onOpen} />
      {hidden > 0 && <Disclosure title={`Ещё ${hidden}`} classes={DS_FOLD}><ConceptModeGroups sheets={rest} onOpen={onOpen} /></Disclosure>}
    </>
  );
}
