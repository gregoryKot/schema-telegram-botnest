// Строки ленты «Моего пути»: обычная запись и свёртка «Трекер: N отметок» (journeyRuns.ts; тап раскрывает).
import { useState, type ReactNode } from 'react';
import {
  type JourneyItem,
  formatJourneyDay,
  journeyTypeMeta,
} from './journeyMeta';
import { trackerRunLabel } from './journeyRuns';

export interface JourneyRowProps {
  subtitle: (item: JourneyItem) => string | null;
  onOpenItem: (item: JourneyItem) => void;
  /** Знак строки (webapp: SignArt по journeyItemLook на бумаге сущности). */
  rowArt?: (item: JourneyItem) => ReactNode;
}

/** Шеврон строки-перехода — SVG, а не глиф «›». */
export const JourneyChevron = () => (
  <svg
    className="jr-chev"
    viewBox="0 0 8 14"
    width="8"
    height="14"
    aria-hidden="true"
  >
    <path
      d="M1.5 1.5 6.5 7l-5 5.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export function JourneyRow({
  item,
  subtitle,
  onOpenItem,
  rowArt,
}: JourneyRowProps & { item: JourneyItem }) {
  const meta = journeyTypeMeta(item.type);
  const sub = subtitle(item);
  return (
    <button
      type="button"
      className="jr-row"
      onClick={() => onOpenItem(item)}
      aria-label={`Открыть: ${meta.label}`}
    >
      {rowArt?.(item)}
      <span className="jr-row-text">
        <span className="jr-row-title">{meta.label}</span>
        <span className="jr-row-sub">
          {formatJourneyDay(item.at)}
          {sub ? ` · ${sub}` : ''}
        </span>
      </span>
      <JourneyChevron />
    </button>
  );
}

/** Подряд идущие отметки трекера: одна строка, тап раскрывает их обычными строками. */
export function JourneyRun({
  items,
  ...row
}: JourneyRowProps & { items: JourneyItem[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="jr-row jr-row--run"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {row.rowArt?.(items[0])}
        <span className="jr-row-text">
          <span className="jr-row-title">{trackerRunLabel(items.length)}</span>
          <span className="jr-row-sub">
            {formatJourneyDay(items[0].at)} —{' '}
            {formatJourneyDay(items[items.length - 1].at)}
          </span>
        </span>
        <JourneyChevron />
      </button>
      {open &&
        items.map((item, i) => <JourneyRow key={i} item={item} {...row} />)}
    </>
  );
}
