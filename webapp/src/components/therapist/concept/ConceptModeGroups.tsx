import { modeGroupLook } from '../../../../../shared/src/theme/entityLook';
import { SignArt } from '../../art/SignArt';
import { FoldText } from '../FoldText';
import type { ModeSheet } from './conceptBlankModel';
import type { RecordRef } from './conceptTabModel';
import '../../../styles/therapist-clients.css'; // .sign-plate

// Группы режимов внутри плитки: знак группы из справочника в круге, под ним режимы строками.
export function ConceptModeGroups({ sheets, onOpen }: { sheets: ModeSheet[]; onOpen: (ref: RecordRef) => void }) {
  return (
    <div className="tcp-modes">
      {sheets.map((s) => (
        <section key={s.id} className="tcp-kg" aria-label={s.title}>
          <h4 className="tcp-kg-head"><span className="sign-plate"><SignArt sign={modeGroupLook(s.lookId).sign} size="nav" /></span>{s.title}</h4>
          <div className="tcp-kg-modes">
            {s.items.map((m) => (
              <FoldText key={m.id} length={m.note?.length ?? 0} what={m.term}>
                <button type="button" className="tcp-kg-m" onClick={() => onOpen({ kind: 'mode', id: m.id })}>
                  <b>{m.term}{m.alias && <em> «{m.alias}»</em>}</b>
                  {m.note && <span>{m.note}</span>}
                </button>
              </FoldText>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
