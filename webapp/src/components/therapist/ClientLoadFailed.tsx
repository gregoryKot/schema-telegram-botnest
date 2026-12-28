import { LineTabs } from '../LineTabs';
import { PaperAlert } from '../paper/PaperAlert';
import { useTr } from '../../utils/addressForm';
import { FILTERS } from './notesModel';

/** Карточка клиента не загрузилась: сбой ≠ «данных нет», выход — «Повторить». У «Записей» ряд отбора остаётся на месте, «—» держит место чисел. */
export function ClientLoadFailed({ tab, onRetry }: { tab: string; onRetry: () => void }) {
  const tr = useTr();
  const notes = tab === 'client_notes';
  return (
    <div className={`ds-page${notes ? ' tk-tab' : ''} tk-col`}>
      {notes && <LineTabs look="scroll" className="tk-subtabs" label="Тип записей" value="all" onPick={() => {}} disabled tabs={FILTERS.map((f) => ({ ...f, count: '—' as const }))} />}
      <PaperAlert sign="cluster" onRetry={onRetry}
        title={tr('Не удалось загрузить карточку клиента. Проверь соединение и повтори', 'Не удалось загрузить карточку клиента. Проверьте соединение и повторите')} />
    </div>
  );
}
