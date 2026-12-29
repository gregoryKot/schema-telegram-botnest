import { useEffect } from 'react';
import type { Section } from './navigation';

const SECTION_OF: Partial<Record<string, Section>> = { '1': 'today', '2': 'diary', '3': 'more' };

/** Клавиши оболочки: ⌘K / Ctrl+K — поиск, ⌘1–3 — разделы клиента. Сеттеры обязаны быть стабильными. */
export function useShellShortcuts(therapistMode: boolean, setSection: (s: Section) => void, setCmdOpen: (open: boolean) => void): void {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmdOpen(true); return; }
      const section = !therapistMode && e.metaKey ? SECTION_OF[e.key] : undefined;
      if (section) { e.preventDefault(); setSection(section); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [therapistMode, setSection, setCmdOpen]);
}
