import { PRACTICE_BOOKING_URL, TG_URL } from './constants'; import { isPracticeHost } from '../../utils/domainChrome';
import { OPERATOR_INN, OPERATOR_NAME, OPERATOR_STATUS } from '../../legal/operator';
interface ChromeProps { phone: boolean; theme: 'light' | 'dark'; onToggleTheme: () => void }
// «Статьи», «Telegram» и тема: на компьютере в шапке, на телефоне (шапка в одну строку) — в футере; разметка одна.
const ThemeBtn = ({ theme, onToggleTheme }: Omit<ChromeProps, 'phone'>) => (
  <button type="button" aria-label="Переключить тему" onClick={onToggleTheme}>{theme === 'dark' ? 'Светлая' : 'Тёмная'}</button>
);
const TgA = () => <a href={TG_URL} target="_blank" rel="noopener noreferrer">Telegram</a>;

const bookHref = () => (isPracticeHost() ? '/#booking' : PRACTICE_BOOKING_URL); // без `booking` (внутренняя страница): домен и «Записаться» — ссылки на главную
export function PlaqueHeader({ phone, theme, onToggleTheme, booking }: ChromeProps & { booking?: { onBook: () => void; open: boolean } }) {
  return (
    <header className="pq-top">
      {booking ? <span>kotlarewski.gr</span> : <a href="/">kotlarewski.gr</a>}
      <nav aria-label="Разделы">
        {!phone && <><ThemeBtn theme={theme} onToggleTheme={onToggleTheme} /><a href="/articles">Статьи</a><TgA /></>}
        {booking ? <button type="button" aria-controls="booking" aria-expanded={booking.open} onClick={booking.onBook}>Записаться</button> : <a href={bookHref()}>Записаться</a>}
      </nav>
    </header>
  );
}

export function PlaqueFooter({ phone, theme, onToggleTheme }: ChromeProps) {
  return (
    <footer className="pq-foot">
      <nav aria-label="Разделы" className="pq-foot-nav"><a href="/articles">Статьи</a><a href="/reviews">Отзывы</a>{phone && <><TgA /><ThemeBtn theme={theme} onToggleTheme={onToggleTheme} /></>}</nav>
      <nav aria-label="Документы" className="pq-foot-legal"><a href="/privacy">Политика конфиденциальности</a><a href="/offer">Оферта</a></nav>
      <span className="pq-foot-req">© {new Date().getFullYear()} {OPERATOR_NAME} · {OPERATOR_STATUS} · ИНН {OPERATOR_INN}</span>
    </footer>
  );
}
