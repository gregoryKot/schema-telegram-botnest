import { PaperAlert } from '../paper/PaperAlert';
import { useTr } from '../../utils/addressForm';

/** Карточка клиента не загрузилась: сбой ≠ «данных нет», выход — «Повторить». */
export function ClientLoadFailed({ onRetry }: { onRetry: () => void }) {
  const tr = useTr();
  return (
    <div className="ds-page tk-col"><PaperAlert sign="cluster" className="tc-error" onRetry={onRetry}
      title={tr('Не удалось загрузить карточку клиента. Проверь соединение и повтори', 'Не удалось загрузить карточку клиента. Проверьте соединение и повторите')} /></div>
  );
}
