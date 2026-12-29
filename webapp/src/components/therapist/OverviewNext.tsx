import type { ClientTab } from './clientSheetTypes';

interface Props {
  /** «Сегодня», «Дальше» или «Дальше по плану». */
  title: string;
  text: string;
  onTab: (tab: ClientTab) => void;
}

/** Пункт плана — первая плитка ряда, единственная с заливкой. Без пункта не рисуется вовсе. */
export function OverviewNext({ title, text, onTab }: Props) {
  return (
    <li className="ds-card ds-card--tile ds-card--accent ov-next">
      <h2>{title}</h2>
      <button type="button" className="ov-now" onClick={() => onTab('plan')}><span className="ov-now-text">{text}</span></button>
    </li>
  );
}
