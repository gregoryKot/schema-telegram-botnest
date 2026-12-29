import { PaperAlert } from '../paper/PaperAlert';
import { useTr } from '../../utils/addressForm';
import { NotesFilterStub } from './ClientNotesTab';
import { clientTabFailed, type ClientTab } from './clientTabFailed';
export function ClientLoadFailed({ tab, onRetry }: { tab: ClientTab; onRetry: () => void }) {
  const tr = useTr();
  return (
    <div className={tab === 'client_notes' ? 'ds-page tk-tab tk-col' : 'ds-page tk-col'}>{tab === 'client_notes' && <NotesFilterStub />}<PaperAlert sign="cluster" onRetry={onRetry}
      title={clientTabFailed(tab)} text={tr('Проверь соединение и повтори', 'Проверьте соединение и повторите')} /></div>
  );
}
