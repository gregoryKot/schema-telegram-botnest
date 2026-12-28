import { ClientEmptyState } from './ClientEmptyState';
import { ASSIGN_TEMPLATES, type AssignPreset } from './assignTemplates';
import { Pebbles } from '../art/PaperArt';

export function ClientNotesEmpty({ onAssign }: { onAssign: (preset: AssignPreset) => void }) {
  return (
    <div className="ds-page tk-tab tk-col">
      <ClientEmptyState art={Pebbles} title="Записей пока нет" text="Клиент пока не писал в дневниках или закрыл их от терапевта. Открытые записи появятся здесь"
        action="Дать дневник" onAction={() => onAssign(ASSIGN_TEMPLATES[1].preset)} />
    </div>
  );
}
