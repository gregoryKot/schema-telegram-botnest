import type { Need } from '../../types';
import { DayShareButton } from '../../share/DayShareButton';
import '../../styles/path.css';

/** Тихая строка под главной кнопкой «Готово»: поправить, история, заметка, поделиться. */
export function CompletionTail({ needs, ratings, date, editLabel, onEdit, onOpenHistory, onOpenNote }: {
  needs: Need[];
  ratings: Record<string, number>;
  date?: string;
  editLabel: string;
  onEdit: () => void;
  /** Уже обёрнутый в goBack переход: «Готово» закрывается, история открывается после. */
  onOpenHistory?: () => void;
  /** Заметка дня — только за сегодня. */
  onOpenNote?: () => void;
}) {
  return (
    <div className="pt-tail">
      <button type="button" className="pt-tail-btn" onClick={onEdit}>{editLabel}</button>
      {onOpenHistory && <button type="button" className="pt-tail-btn" onClick={onOpenHistory}>История</button>}
      {onOpenNote && <button type="button" className="pt-tail-btn" onClick={onOpenNote}>Заметка</button>}
      <DayShareButton needs={needs} ratings={ratings} date={date} className="pt-tail-btn" />
    </div>
  );
}
