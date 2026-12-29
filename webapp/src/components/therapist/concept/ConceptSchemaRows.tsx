import { Disclosure, DS_FOLD } from '../../../../../shared/src/components/Disclosure';
import type { SignKey } from '../../../../../shared/src/theme/entityLook';
import { SignArt } from '../../art/SignArt';
import { FoldText } from '../FoldText';
import type { RecordRef } from './conceptTabModel';

/** Столько схем видно сразу, остальные — под «Ещё N». */
export const SCHEMAS_SHOWN = 5;

export interface SchemaRow { id: string; term: string; note: string; sign?: SignKey }

/** Схемы бланка строками: нажатие открывает лист записи, длинное убеждение свёрнуто. */
export function ConceptSchemaRows({ rows, onOpen }: { rows: SchemaRow[]; onOpen: (ref: RecordRef) => void }) {
  const list = (items: SchemaRow[]) => (
    <ul className="tcp-sch-list">
      {items.map((s) => (
        <li key={s.id}>
          <FoldText length={s.note.length} what={s.term}>
            <button type="button" className="tcp-blank-sch" onClick={() => onOpen({ kind: 'schema', id: s.id })}>
              {s.sign ? <SignArt sign={s.sign} size="nav" /> : <span />}
              <span><b>{s.term}</b><span className={s.note ? undefined : 'tcp-blank-quiet'}>{s.note || '+ убеждение'}</span></span>
            </button>
          </FoldText>
        </li>
      ))}
    </ul>
  );
  const rest = rows.slice(SCHEMAS_SHOWN);
  return (
    <>
      {list(rows.slice(0, SCHEMAS_SHOWN))}
      {rest.length > 0 && <Disclosure title={`Ещё ${rest.length}`} classes={DS_FOLD}>{list(rest)}</Disclosure>}
    </>
  );
}
