import { useState } from 'react';

/**
 * Какие группы палитры раскрыты: каталог (все свёрнуты) и «Этот клиент» (раскрыты) —
 * одна механика сворачивания, разный только начальный набор.
 */
export function useOpenSet(initial: readonly string[] = []): [(id: string) => boolean, (id: string) => void] {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(initial));
  const toggle = (id: string) => setOpen(prev => {
    const next = new Set(prev);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  return [id => open.has(id), toggle];
}
