// Раскрытое объяснение и откуда открыт пример целиком.
import { useState } from 'react';
import { trackConceptFullExample } from '../../../../../shared/src/share/analyticsFullConcept';
import { api } from '../../../api';

/** С этой ширины объяснение стоит колонкой справа; то же условие — в full-concept-help.css. */
export const FC_HELP_WIDE = '(min-width: 1400px)';

export const isFcHelpWide = () => !!window.matchMedia?.(FC_HELP_WIDE).matches;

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
  // В колонке справа объяснение раскрыто сразу: место под него отведено, поле ответа оно не двигает.
  const [open, setOpen] = useState(isFcHelpWide);
  const [example, setShown] = useState<FcHelpState['example']>(null);
  const setExample: FcHelpState['setExample'] = (from) => {
    if (from) trackConceptFullExample(api);
    setShown(from);
  };
  const leave = () => {
    if (!isFcHelpWide()) setOpen(false);
  };
  return { open, setOpen, leave, example, setExample };
}
