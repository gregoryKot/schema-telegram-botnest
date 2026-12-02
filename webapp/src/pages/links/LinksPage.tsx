// Страница ссылок визитки (kotlarewski.gr/privet) — одна ссылка для шапок соцсетей, вид «Табличка на двери»:
// приветствие, кнопка записи и таблица строк. Статична, данных не грузит; ссылки — <a href> в той же вкладке.
import { PlaqueFrame } from '../landing/PlaqueShell';
import { AUTHOR_NAME, AUTHOR_PHOTO, PlaquePhoto } from '../landing/PlaquePhoto';
import { BOOKING, LINKS } from './linksData';
import { LinkRows } from './LinkRow';
import { trackLinksClick } from './trackLinksClick';

export function LinksPage() {
  return (
    <PlaqueFrame footer={false}>
      <div className="pq-hi">
        <img className="pq-hi-photo" src={AUTHOR_PHOTO} alt={AUTHOR_NAME} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        <h1 className="pq-name">Привет<span className="pq-dot">.</span></h1>
      </div>
      <div className="pq-rule" />
      <main className="pq-main pq-links">
        <div className="pq-col">
          <p className="pq-lead">Я {AUTHOR_NAME}. Работаю в подходе <span className="pq-mark">схема-терапия</span>.</p>
          <div className="pq-cta">
            <a className="pq-btn" href={BOOKING.main.href} onClick={() => trackLinksClick(BOOKING.main.id)}>{BOOKING.title}</a>
            <span>{BOOKING.note}</span>
          </div>
          <LinkRows links={LINKS} />
        </div>
        <PlaquePhoto />
      </main>
    </PlaqueFrame>
  );
}
