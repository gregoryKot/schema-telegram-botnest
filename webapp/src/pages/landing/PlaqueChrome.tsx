import { TG_URL } from './constants';
import { OPERATOR_INN, OPERATOR_NAME, OPERATOR_STATUS } from '../../legal/operator';

interface ChromeProps { phone: boolean; theme: 'light' | 'dark'; onToggleTheme: () => void }

// «Статьи», «Telegram» и тема: на компьютере в шапке, на телефоне (шапка в одну строку) — в футере; разметка одна.
const ThemeBtn = ({ theme, onToggleTheme }: Omit<ChromeProps, 'phone'>) => (
  <button type="button" aria-label="Переключить тему" onClick={onToggleTheme}>{theme === 'dark' ? 'Светлая' : 'Тёмная'}</button>
);
const TgA = () => <a href={TG_URL} target="_blank" rel="noopener noreferrer">Telegram</a>;

export function PlaqueHeader({ phone, theme, onToggleTheme, onBook, open }: ChromeProps & { onBook: () => void; open: boolean }) {
  return (
    <header className="pq-top">
      <span>kotlarewski.gr</span>
      <nav aria-label="Разделы">
        {!phone && <><ThemeBtn theme={theme} onToggleTheme={onToggleTheme} /><a href="/articles">Статьи</a><TgA /></>}
        <button type="button" aria-controls="booking" aria-expanded={open} onClick={onBook}>Записаться</button>
      </nav>
    </header>
  );
}

export function PlaqueFooter({ phone, theme, onToggleTheme }: ChromeProps) {
  return (
    <footer className="pq-foot">
      <span>© {new Date().getFullYear()} {OPERATOR_NAME} · {OPERATOR_STATUS} · ИНН {OPERATOR_INN}</span>
      <nav aria-label="Ссылки">
        {phone && <><ThemeBtn theme={theme} onToggleTheme={onToggleTheme} /><TgA /></>}
        <a href="/articles">Статьи</a>
        <a href="/reviews">Отзывы</a>
        <a href="/privacy">Политика конфиденциальности</a>
        <a href="/offer">Оферта</a>
      </nav>
    </footer>
  );
}
