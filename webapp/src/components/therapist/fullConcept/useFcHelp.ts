// Раскрытое объяснение и откуда открыт пример целиком.
import { useState } from 'react';

/** С этой ширины объяснение стоит колонкой справа; то же условие — в full-concept-help.css. */
export const FC_HELP_WIDE = '(min-width: 1400px)';

export interface FcHelpState {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Переход к другому вопросу: под вопросом объяснение сворачивается, колонкой — остаётся. */
  leave: () => void;
  /** null — пример целиком закрыт. */
  example: 'toc' | 'question' | null;
  setExample: (from: 'toc' | 'question' | null) => void;
}

export function useFcHelp(): FcHelpState {
  const [open, setOpen] = useState(false);
  const [example, setExample] = useState<FcHelpState['example']>(null);
  const leave = () => {
    if (!window.matchMedia?.(FC_HELP_WIDE).matches) setOpen(false);
  };
  return { open, setOpen, leave, example, setExample };
}
