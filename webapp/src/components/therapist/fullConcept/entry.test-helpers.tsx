import { useState } from 'react';
import type { ClientDetail } from '../clientSheetTypes';
import { FullConceptEntry, type ConceptScreen } from './FullConceptEntry';

/** Вход вместе с состоянием вкладки: какой экран открыт, помнит ClientConceptTab. */
export function EntryHarness({ detail }: { detail: ClientDetail }) {
  const [open, setOpen] = useState<ConceptScreen | null>(null);
  return <FullConceptEntry detail={detail} open={open} onOpen={setOpen} />;
}
