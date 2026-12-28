import { isRated } from '../../../../shared/src/needs/ratingRecord';

/**
 * «Убрать оценку» (правило №31): строка дня удаляется у человека, пары и терапевта.
 * Без подтверждения — новый ответ на шкале вернёт оценку. Нет оценки — кнопки нет.
 */
export function RemoveRatingButton({ value, onRemove }: { value: number; onRemove?: () => void }) {
  if (!onRemove || !isRated({ v: value }, 'v')) return null;
  return (
    <button type="button" className="ds-link tq-more" onClick={onRemove}>
      Убрать оценку
    </button>
  );
}
