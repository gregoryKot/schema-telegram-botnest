import { useRef } from 'react';
import { Dropdown } from '../components/Dropdown';
import { RowMenuItem } from '../components/RowMenu';
import { useMenuPick } from '../components/useMenuPick';
import type { SheetPlace } from '../../../shared/src/share/sheetAnalytics';
import type { SheetOption } from './taskSheets';
import { useSheetDownload } from './useSheetDownload';
import '../styles/sheet-button.css';

/** «Скачать PDF»: один лист — сразу файл, несколько — меню. Пустой список — кнопки нет. */
export function SheetButton({ sheets, place, label = 'Скачать PDF' }: { sheets: SheetOption[]; place: SheetPlace; label?: string }) {
  const { busy, note, download } = useSheetDownload(place);
  const { open, setOpen, btnRef, pick } = useMenuPick();
  const wrapRef = useRef<HTMLSpanElement>(null);
  if (sheets.length === 0) return null;
  const many = sheets.length > 1;
  return (
    <>
      <span ref={wrapRef} className="ws-btn">
        <button ref={btnRef} type="button" className="ds-btn ds-btn--sm ds-btn--secondary" disabled={busy} aria-busy={busy || undefined}
          {...(many ? { 'aria-haspopup': 'menu' as const, 'aria-expanded': open } : {})}
          onClick={() => (many ? setOpen((o) => !o) : void download(sheets[0].request))}>
          {busy ? 'Готовлю…' : label}
        </button>
        {open && (
          <Dropdown anchorRef={wrapRef} onClose={() => setOpen(false)} role="menu" label="Какой лист скачать" className="pl-menu" portal>
            {sheets.map((s) => <RowMenuItem key={s.label} onClick={pick(() => void download(s.request))}>{s.label}</RowMenuItem>)}
          </Dropdown>
        )}
      </span>
      {note && <span className="ws-note ds-sub" role="status">{note}</span>}
    </>
  );
}
