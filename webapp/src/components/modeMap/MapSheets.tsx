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
  activeId: number | null;
  onPick: (id: number) => void;
  /** Строка под названием: день правки (десктоп) или день и число фигур (телефон). */
  metaOf: (id: number) => string;
  /** Последняя плитка сетки («+ Новая карта» на компьютере). */
  tail?: ReactNode;
}

/** Раздел «Карты» вкладки «Графические карты»: лист бумаги на карту — знак и тип, название, день правки. Открытая — aria-current. */
export function MapSheets({ maps, activeId, onPick, metaOf, tail }: Props) {
  return (
    <BlankSection sign={KIND_LOOK.personality.sign} title="Карты" meta={maps.length}>
      <div className="mm2-sheets">
        {maps.map(m => {
          const look = KIND_LOOK[m.kind];
          return (
            <button key={m.id} type="button" className="pp-paper mm2-sheet" style={hueStyle(look.hue) as CSSProperties}
              title={KIND_META[m.kind].label} aria-current={m.id === activeId ? 'true' : undefined} onClick={() => onPick(m.id)}>
              <span className="mm2-sheet-eye"><SignArt sign={look.sign} size="row" />{KIND_META[m.kind].label}</span>
              <b>{m.title}</b>
              <small>{metaOf(m.id)}</small>
            </button>
          );
        })}
        {tail}
      </div>
    </BlankSection>
  );
}

/** Заголовок открытой карты в виде заголовка раздела «бланка»: знак типа, название (или поле переименования), «открыта», меню. */
export function OpenMapHead({ kind, title, field, menu }: { kind: ModeMapMeta['kind']; title: string; field?: ReactNode; menu?: ReactNode }) {
  return (
    <div className="tcp-blank-h mm2-open-h">
      <SignArt sign={KIND_LOOK[kind].sign} size="row" />
      {field ?? <h3>{title}</h3>}
      <small>открыта</small>
      {menu}
    </div>
  );
}
