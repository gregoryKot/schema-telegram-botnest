import { useState } from 'react';
import type { ClientDetail } from './clientSheetTypes';
import { GuideSection } from './guide/GuideSection';
import { NoteCard } from './NoteCard';
import { buildNoteItems } from './notesModel';
import '../../styles/therapist-notes.css';

/** «Между сессиями» (клиент с приложением): три последние записи клиента теми же строками, что во вкладке «Записи».
 *  Записей нет — блока нет. */
export function OverviewBetween({ detail }: { detail: Pick<ClientDetail, 'clientDiary' | 'setClientTab'> }) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const items = buildNoteItems(detail.clientDiary, [], []).slice(0, 3);
  if (items.length === 0) return null;
  return (
    <GuideSection title="Между сессиями" action={<button type="button" className="ds-link tcp-more" onClick={() => detail.setClientTab('client_notes')}>Все записи</button>}>
      <div className="tn-quiet">
        {items.map((item) => <NoteCard key={item.key} item={item} expanded={openKey === item.key} onToggle={() => setOpenKey(openKey === item.key ? null : item.key)} />)}
      </div>
    </GuideSection>
  );
}
