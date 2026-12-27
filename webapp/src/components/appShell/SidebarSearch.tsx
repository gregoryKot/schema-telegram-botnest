// «Перейти к… ⌘K» в боковом меню кабинета терапевта (палитра команд): под «Клиент / Терапевт»; в свёрнутом
// меню — одна лупа. У клиента поиск стоит в верхней строке (ShellTopbar), на телефоне — FindButton.
import { useEffect } from 'react';
import { preloadPalette } from './paletteChunk';

export function SidebarSearch({ rail, onSearch }: { rail?: boolean; onSearch: () => void }) {
  // Палитра грузится отдельным куском: заранее, иначе первые буквы после ⌘K теряются.
  useEffect(preloadPalette, []);
  return (
    <button type="button" className={`sb-item sb-search${rail ? ' sb-rail-item' : ''}`} aria-label={rail ? 'Перейти к…' : undefined} onClick={onSearch}>
      <svg className="sb-search-ic" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
        <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M15.5 15.5 L20.5 20.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {!rail && <><span>Перейти к…</span><span className="ds-kbd kbd-hint sb-search-kbd">⌘K</span></>}
    </button>
  );
}
