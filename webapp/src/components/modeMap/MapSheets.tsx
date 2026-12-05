import type { CSSProperties, ReactNode, Ref } from 'react';
import { hueStyle } from '../../lib/tone';
import { SignArt } from '../art/SignArt';
import { BlankSection } from '../therapist/blank/BlankSection';
import { KIND_LOOK } from './kindLook';
import { KIND_META } from './mapKinds';
import { mapEditedLabel } from './mapCardMeta';
import '../../styles/modemap-sheets.css';

export interface MapSheet { id: number; title: string; kind: keyof typeof KIND_META; updatedAt: string }

interface Props<T extends MapSheet> {
  maps: readonly T[];
  activeId: number | null;
  /** Подпись под названием; по умолчанию — день правки. */
  sub?: (m: T) => string;
  onPick: (id: number) => void;
  /** Карта, у которой вместо названия поле переименования (рисует вызывающий: у него состояние и сохранение). */
  editingId?: number | null;
  renderEdit?: (m: T) => ReactNode;
  /** Пунктирная плитка «+ Новая карта»; без `onNew` её нет (телефон — только просмотр). */
  onNew?: () => void;
  newRef?: Ref<HTMLButtonElement>;
  newOpen?: boolean;
  creating?: boolean;
}

/** Раздел «Карты» бланка: карта — лист со знаком и оттенком своего типа (kindLook.ts), открытая — с рамкой. */
export function MapSheets<T extends MapSheet>({ maps, activeId, sub = m => mapEditedLabel(m.updatedAt), onPick, editingId = null, renderEdit, onNew, newRef, newOpen, creating }: Props<T>) {
  return (
    <BlankSection sign="cluster" title="Карты" meta={maps.length}>
      <div className="mm2-sheets">
        {maps.map(m => {
          const look = KIND_LOOK[m.kind];
          const head = <span className="mm2-sheet-eye"><SignArt sign={look.sign} size="row" />{KIND_META[m.kind].label}</span>;
          const cls = `pp-paper mm2-sheet${m.id === activeId ? ' is-active' : ''}`;
          const style = hueStyle(look.hue) as CSSProperties;
          if (editingId === m.id && renderEdit) return <div key={m.id} className={cls} style={style}>{head}{renderEdit(m)}</div>;
          const when = sub(m);
          return (
            <button key={m.id} type="button" className={cls} style={style} aria-current={m.id === activeId ? 'true' : undefined} onClick={() => onPick(m.id)}>
              {head}<b className="mm2-sheet-title">{m.title}</b>{when && <span className="mm2-sheet-sub">{when}</span>}
            </button>
          );
        })}
        {onNew && (
          <button ref={newRef} type="button" className={`mm2-sheet-new${newOpen ? ' is-active' : ''}`} onClick={onNew} disabled={creating} aria-busy={creating || undefined}>
            {creating ? '…' : <><span aria-hidden>+</span> Новая карта</>}
          </button>
        )}
      </div>
    </BlankSection>
  );
}
