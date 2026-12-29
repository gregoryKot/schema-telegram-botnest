import type { CSSProperties, ReactNode } from 'react';
import type { ModeMapMeta } from '../../api';
import { hueStyle } from '../../lib/tone';
import { SignArt } from '../art/SignArt';
import { BlankSection } from '../therapist/blank/BlankSection';
import { KIND_LOOK } from './kindLook';
import { KIND_META } from './mapKinds';
import '../../styles/modemap-d.css';

interface Props {
  maps: Pick<ModeMapMeta, 'id' | 'title' | 'kind'>[];
  onPick: (id: number) => void;
  /** Строка под названием: день правки и число фигур. */
  metaOf: (id: number) => string;
}

/** Список карт на телефоне: лист бумаги на карту — знак и тип, название, день правки. */
export function MapSheets({ maps, onPick, metaOf }: Props) {
  return (
    <BlankSection title="Карты" meta={maps.length}>
      <div className="mm2-sheets">
        {maps.map(m => (
          <button key={m.id} type="button" className="pp-paper mm2-sheet" style={hueStyle(KIND_LOOK[m.kind].hue) as CSSProperties}
            title={KIND_META[m.kind].label} onClick={() => onPick(m.id)}>
            <span className="mm2-sheet-eye"><SignArt sign={KIND_LOOK[m.kind].sign} size="row" />{KIND_META[m.kind].label}</span>
            <b>{m.title}</b><small>{metaOf(m.id)}</small>
          </button>
        ))}
      </div>
    </BlankSection>
  );
}

/** Заголовок открытой карты в виде заголовка раздела «бланка»: название (или поле переименования), «открыта», меню. */
export function OpenMapHead({ title, field, menu }: { title: string; field?: ReactNode; menu?: ReactNode }) {
  return (
    <div className="tcp-blank-h mm2-open-h">
      {field ?? <h3>{title}</h3>}
      <small>открыта</small>
      {menu}
    </div>
  );
}
