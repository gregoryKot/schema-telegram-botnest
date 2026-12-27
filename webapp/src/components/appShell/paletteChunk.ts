// Палитра ⌘K — отдельный кусок сборки. React.lazy даже для уже скачанного куска держит
// пустой fallback ~300 мс, и буквы после ⌘K терялись: пришедший модуль рисуем напрямую.
import { createElement, lazy, useState, type ComponentProps } from 'react';
import type { CommandPalette } from '../CommandPalette';

let loaded: typeof CommandPalette | undefined;
const load = () => import('../CommandPalette');
const Lazy = lazy(() => load().then(m => ({ default: m.CommandPalette })));

export const preloadPalette = () => { void load().then(m => { loaded = m?.CommandPalette; }); };

export function PaletteChunk(props: ComponentProps<typeof CommandPalette>) {
  const [View] = useState(() => loaded ?? Lazy); // выбор на всё открытие: смена посередине стёрла бы набранное
  return createElement(View, props);
}
