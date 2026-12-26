import type { PrintItem } from './pathPrintModel';

/** Пункты фазы на листе печати. */
export function PrintItems({ items }: { items: PrintItem[] }) {
  if (items.length === 0) return <p className="prt-empty">Пунктов нет</p>;
  return (
    <ul className="prt-items">
      {items.map((i, n) => (
        <li key={n}>
          <span className="prt-status">{i.status}</span> {i.text}
          {i.work && <span className="prt-work">{i.work}</span>}
        </li>
      ))}
    </ul>
  );
}
