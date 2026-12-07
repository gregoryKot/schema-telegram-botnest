// Строка страницы ссылок: ссылка со стрелкой либо раскрывающаяся строка с текстом и площадками.
// Все ссылки — обычные <a href> в той же вкладке; клик по каждой шлёт свою цель.
import { useState } from 'react';
import { PlaqueRow, PqP } from '../landing/PlaqueRow';
import { PlaqueLinkRow } from '../landing/PlaqueSum';
import { toggleRow } from '../landing/toggleRow';
import { isFold, readyLinks, rowKey, type LinkItem, type PlaceLink, type ReadyLink } from './linksModel';
import { trackLinksClick } from './trackLinksClick';

const WHERE: Record<PlaceLink['title'], string> = { Telegram: 'в Telegram', MAX: 'в MAX', Threads: 'в Threads', ВКонтакте: 'во ВКонтакте', Дзен: 'в Дзене' };

function LinkRow({ id, link, open, onToggle }: { id: string; link: ReadyLink; open: boolean; onToggle: () => void }) {
  const { main } = link;
  if (main && !isFold(link)) {
    return <PlaqueLinkRow label={link.label} answer={link.title} href={main.href} onClick={() => trackLinksClick(main.id)} />;
  }
  return (
    <PlaqueRow id={id} label={link.label} answer={link.title} open={open} onToggle={onToggle}>
      {link.text?.map((t) => <PqP key={t}>{t}</PqP>)}
      {link.quotes && <ul className="pq-quotes">{link.quotes.map((q) => <li key={q}>«{q}»</li>)}</ul>}
      <p className="pq-out">
        {main && <a href={main.href} onClick={() => trackLinksClick(main.id)}>{link.cta ?? link.title}</a>}
        {link.places.map((p) => (
          <a key={p.id} href={p.href} aria-label={`${link.placesName ?? link.title} ${WHERE[p.title]}`} onClick={() => trackLinksClick(p.id)}>{p.title}</a>
        ))}
      </p>
    </PlaqueRow>
  );
}

/** Таблица строк; всё свёрнуто, пока строку не открыли. */
export function LinkRows({ links }: { links: readonly LinkItem[] }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  return (
    <nav aria-label="Ссылки" className="pq-rows">
      {readyLinks(links).map((link) => {
        const id = rowKey(link);
        return <LinkRow key={id} id={id} link={link} open={open.has(id)} onToggle={() => setOpen((s) => toggleRow(s, id))} />;
      })}
    </nav>
  );
}
