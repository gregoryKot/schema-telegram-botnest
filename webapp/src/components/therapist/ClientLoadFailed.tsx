import { PaperAlert } from '../paper/PaperAlert';
import { useTr } from '../../utils/addressForm';
import { NotesFilterStub } from './ClientNotesTab';
/** Карточка клиента не загрузилась: сбой ≠ «данных нет», выход — «Повторить». */
export function ClientLoadFailed({ tab, onRetry }: { tab: string; onRetry: () => void }) {
  const tr = useTr();
  return (
    <div className={tab === 'client_notes' ? 'ds-page tk-tab tk-col' : 'ds-page tk-col'}>{tab === 'client_notes' && <NotesFilterStub />}<PaperAlert sign="cluster" onRetry={onRetry}
      title={tr('Не удалось загрузить карточку клиента. Проверь соединение и повтори', 'Не удалось загрузить карточку клиента. Проверьте соединение и повторите')} /></div>
  );
}
