import { PaperAlert } from '../paper/PaperAlert';
import { useTr } from '../../utils/addressForm';

/** Настройки не пришли: разделы, которые их показывают, скрыты — вместо выдуманных значений по умолчанию. */
export function SettingsLoadFailed({ onRetry }: { onRetry: () => void }) {
  const tr = useTr();
  return (
    <PaperAlert title="Настройки не загрузились." onRetry={onRetry}
      text={tr('Уведомления и обращение появятся после загрузки. Проверь связь.', 'Уведомления и обращение появятся после загрузки. Проверьте связь.')} />
  );
}
