import type { ClientTab } from './clientSheetTypes';
import { planSize } from './overviewTextFit';

interface Props {
  /** «Сегодня», «Дальше» или «Дальше по плану». */
  title: string;
  text: string;
  onTab: (tab: ClientTab) => void;
}

/** Акцентное поле с пунктом плана. Без пункта не рисуется вовсе: пустое поле ничего не сообщает. */
export function OverviewNext({ title, text, onTab }: Props) {
  return (
    <section className="ds-card ds-card--accent ov-next">
      <h2>{title}</h2>
      <button type="button" className={`ov-now${planSize(text)}`} onClick={() => onTab('plan')}>
        <span className="ov-now-text">{text}</span>
      </button>
    </section>
  );
}
