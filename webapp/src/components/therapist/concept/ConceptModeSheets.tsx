import type { CSSProperties } from 'react';
import { modeGroupLook } from '../../../../../shared/src/theme/entityLook';
import { SignArt } from '../../art/SignArt';
import type { ModeSheet } from './conceptBlankModel';
import type { RecordRef } from './conceptTabModel';

// Четыре цветных листа групп режимов: оттенок и знак — группы из справочника; пустой лист — тихий «+ режим».
export function ConceptModeSheets({ sheets, onOpen, onAdd }: { sheets: ModeSheet[]; onOpen: (ref: RecordRef) => void; onAdd: () => void }) {
  return (
    <div className="tcp-modes">
      {sheets.map((s) => {
        const look = modeGroupLook(s.lookId);
        return (
          <section key={s.id} className={`pp-paper tcp-kg${s.wide ? ' tcp-kg--wide' : ''}`} style={{ '--h': look.hue } as CSSProperties} aria-label={s.title}>
            <h4 className="tcp-kg-head"><SignArt sign={look.sign} size="row" />{s.title}</h4>
            {s.items.length === 0
              ? <button type="button" className="ds-link tcp-add" aria-label={`Добавить режим: ${s.title}`} onClick={onAdd}>+ режим</button>
              : (
                <div className="tcp-kg-modes">
                  {s.items.map((m) => (
                    <button key={m.id} type="button" className="tcp-kg-m" onClick={() => onOpen({ kind: 'mode', id: m.id })}>
                      <b>{m.term}{m.alias && <em> · «{m.alias}»</em>}</b>
                      {m.note && <span>{m.note}</span>}
                    </button>
                  ))}
                </div>
              )}
          </section>
        );
      })}
    </div>
  );
}
