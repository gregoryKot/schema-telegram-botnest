import type { ClientTab } from './clientSheetTypes';
import { isLongPlan } from './overviewTextFit';

interface Props {
  /** «Сегодня», «Дальше» или «Дальше по плану». */
  title: string;
  text: string;
  onTab: (tab: ClientTab) => void;
}

/** Акцентное поле с пунктом плана. Без пункта не рисуется вовсе: пустое поле ничего не сообщает. */
export function OverviewNext({ title, text, onTab }: Props) {
  return (
    <section className="ov-field ov-next">
      <h2>{title}</h2>
      <button type="button" className={`ov-now${isLongPlan(text) ? ' is-long' : ''}`} onClick={() => onTab('plan')}>
        <span className="ov-now-text">{text}</span>
      </button>
    </section>
  );
}
