import { useRef } from 'react';
import { Dropdown } from '../../Dropdown';
import { ConceptMenuItem as MenuItem } from './ConceptMenuItem';
import { useMenuPick } from '../../useMenuPick';
import type { ConceptExtra } from './conceptExtras';
import { CONCEPT_EXPORT_EMPTY } from '../../../../../shared/src/therapy/conceptExport';
import type { ConceptShare } from './useConceptShare';
import { CONCEPT_SHARE_TITLE, conceptShareHint } from './conceptShareText';

// Меню «⋯» шапки вкладки «Концептуализация» (#879): схема случая, показ клиенту, «Главное», экспорт, сверка с YSQ и история версий — редкие действия в одном меню, закрывается по выбору пункта.
export function ConceptMoreMenu({ onExport, exportEmpty, extras = [], onExtra, share, onBrief, onSchema, onForm }: {
  onExport: () => void; exportEmpty: boolean; share?: ConceptShare | null; onBrief?: () => void; onSchema?: () => void; onForm?: () => void;
  extras?: { key: ConceptExtra; label: string }[]; onExtra?: (k: ConceptExtra) => void;
}) {
  const { open, setOpen, btnRef, pick } = useMenuPick();
  const wrapRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={wrapRef} className="tcp-more">
      <button
        ref={btnRef} type="button"
        className="ds-btn ds-btn--icon"
        aria-label="Ещё действия"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
      >
        ⋯
      </button>
      {open && (
        <Dropdown anchorRef={wrapRef} onClose={() => setOpen(false)} role="menu" label="Ещё действия" className="tcp-menu">
          {share && (
            <MenuItem role="menuitemcheckbox" aria-checked={share.shared} icon={share.shared ? 'check' : 'map'} hint={conceptShareHint(share.sharedAt)}
              disabled={share.busy} onClick={pick(() => void share.toggle())}>{CONCEPT_SHARE_TITLE}</MenuItem>
          )}
          {onSchema && <MenuItem icon="map" onClick={pick(onSchema)}>Схема случая</MenuItem>}
          {onBrief && <MenuItem icon="grid" onClick={pick(onBrief)}>Главное на весь экран</MenuItem>}
          {onForm && <MenuItem icon="file" onClick={pick(onForm)}>Заполнить по вопросам</MenuItem>}
          <MenuItem icon="file" disabled={exportEmpty} hint={exportEmpty ? CONCEPT_EXPORT_EMPTY : undefined} onClick={pick(onExport)}>Экспорт текстом</MenuItem>
          {extras.map((x) => <MenuItem key={x.key} icon={x.key === 'ysq' ? 'check' : 'refresh'} onClick={pick(() => onExtra?.(x.key))}>{x.label}</MenuItem>)}
        </Dropdown>
      )}
    </div>
  );
}
