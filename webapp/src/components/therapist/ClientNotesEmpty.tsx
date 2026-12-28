import { ClientEmptyState } from './ClientEmptyState';
import { ASSIGN_TEMPLATES, type AssignPreset } from './assignTemplates';
import { Pebbles } from '../art/PaperArt';

export function ClientNotesEmpty({ onAssign }: { onAssign: (preset: AssignPreset) => void }) {
  return (
    <div className="ds-page tk-tab tk-col">
      <ClientEmptyState art={Pebbles} title="Записей пока нет" text="В дневниках пока пусто или доступ к ним закрыт. Открытые записи появятся здесь"
        action="Дать дневник" onAction={() => onAssign(ASSIGN_TEMPLATES[1].preset)} />
    </div>
  );
}
