import { PaperAlert } from '../../components/paper/PaperAlert';

/** Записи дневника не загрузились: плашка на месте верхней карточки, а не вечный силуэт. */
export function PatternsEntriesError({ onRetry }: { onRetry?: () => void }) {
  return <PaperAlert title="Записи дневника не загрузились." onRetry={onRetry} />;
}
