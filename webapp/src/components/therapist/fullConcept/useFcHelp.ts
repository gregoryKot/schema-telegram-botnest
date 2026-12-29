// Раскрытое объяснение и откуда открыт пример целиком.
import { useState } from 'react';
import { trackConceptFullExample } from '../../../../../shared/src/share/analyticsFullConcept';
import { api } from '../../../api';

export interface FcHelpState {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** Переход к другому вопросу: объяснение сворачивается. */
  leave: () => void;
  /** null — пример целиком закрыт. */
  example: 'toc' | 'question' | null;
  setExample: (from: 'toc' | 'question' | null) => void;
}

export function useFcHelp(): FcHelpState {
  const [open, setOpen] = useState(false);
  const [example, setShown] = useState<FcHelpState['example']>(null);
  const setExample: FcHelpState['setExample'] = (from) => {
    if (from) trackConceptFullExample(api);
    setShown(from);
  };
  const leave = () => setOpen(false);
  return { open, setOpen, leave, example, setExample };
}
