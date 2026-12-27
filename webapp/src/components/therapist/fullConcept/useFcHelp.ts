// Раскрытое объяснение (остаётся раскрытым на следующих вопросах) и откуда открыт пример.
import { useState } from 'react';

export interface FcHelpState {
  open: boolean;
  setOpen: (open: boolean) => void;
  /** null — пример целиком закрыт. */
  example: 'toc' | 'question' | null;
  setExample: (from: 'toc' | 'question' | null) => void;
}

export function useFcHelp(): FcHelpState {
  const [open, setOpen] = useState(false);
  const [example, setExample] = useState<FcHelpState['example']>(null);
  return { open, setOpen, example, setExample };
}
