import type { CSSProperties } from 'react';
import { modeGroupLook } from '../../../../../shared/src/theme/entityLook';
import { SignArt } from '../../art/SignArt';
import type { ModeSheet } from './conceptBlankModel';
import type { RecordRef } from './conceptTabModel';

// Четыре цветных листа групп режимов: оттенок и знак — группы из справочника; пустой лист — тихий «+ режим».
export function ConceptModeSheets({ sheets, onOpen }: { sheets: ModeSheet[]; onOpen: (ref: RecordRef) => void }) {
  return (
    <div className="tcp-modes">
      {sheets.filter((s) => s.items.length > 0).map((s) => {
        const look = modeGroupLook(s.lookId);
        return (
          <section key={s.id} className={`pp-paper tcp-kg`} style={{ '--h': look.hue } as CSSProperties} aria-label={s.title}>
            <h4 className="tcp-kg-head"><SignArt sign={look.sign} size="row" />{s.title}</h4>
            <div className="tcp-kg-modes">
              {s.items.map((m) => (
                <button key={m.id} type="button" className="tcp-kg-m" onClick={() => onOpen({ kind: 'mode', id: m.id })}>
                  <b>{m.term}{m.alias && <em> «{m.alias}»</em>}</b>
                  {m.note && <span>{m.note}</span>}
                </button>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
