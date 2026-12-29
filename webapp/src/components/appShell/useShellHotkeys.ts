import { useEffect } from 'react';
import type { Section } from './navigation';

const DIGIT_SECTION: Record<string, Section> = { '1': 'today', '2': 'diary', '3': 'more' };

/** ⌘K — «Перейти к…», ⌘1–3 — разделы клиента. Сеттеры стабильны (useOverlays, useCallback). */
export function useShellHotkeys({ therapistMode, setSection, openPalette }: {
  therapistMode: boolean;
  setSection: (s: Section) => void;
  openPalette: (open: boolean) => void;
}) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(true); return; }
      const section = !therapistMode && e.metaKey ? DIGIT_SECTION[e.key] : undefined;
      if (section) { e.preventDefault(); setSection(section); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [therapistMode, setSection, openPalette]);
}
