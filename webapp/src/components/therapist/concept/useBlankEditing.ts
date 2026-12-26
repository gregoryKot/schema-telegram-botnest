import { useState } from 'react';
import type { ConceptTextField } from '../../../../../shared/src/therapy/clientSheetHelpers';

type Editable = ConceptTextField | 'concern';

/** Что сейчас правят: раздел стоит на месте, даже если из него всё стёрли. */
export function useBlankEditing() {
  const [editing, setEditing] = useState<ReadonlySet<Editable>>(new Set());
  const mark = (field: Editable, open: boolean) => setEditing((was) => {
    const next = new Set(was);
    if (open) next.add(field); else next.delete(field);
    return next;
  });
  return [editing, mark] as const;
}
