import { Fragment, type ReactNode } from 'react';
import type { Need } from '../../types';
import { DayShareButton } from '../../share/DayShareButton';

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
  const items: ReactNode[] = [
    <button type="button" className="tq-tail-btn" onClick={onEdit}>{editLabel}</button>,
    onOpenHistory && <button type="button" className="tq-tail-btn" onClick={onOpenHistory}>История</button>,
    onOpenNote && <button type="button" className="tq-tail-btn" onClick={onOpenNote}>Заметка</button>,
    <DayShareButton needs={needs} ratings={ratings} date={date} className="tq-tail-btn" />,
  ].filter(Boolean);
  return (
    <div className="tq-tail">
      {items.map((item, i) => <Fragment key={i}>{i > 0 && <span aria-hidden="true">·</span>}{item}</Fragment>)}
    </div>
  );
}
