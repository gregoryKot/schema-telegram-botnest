import { useState, useEffect, useCallback } from 'react';
import { api } from '../api';
import { scrollIntoViewSafe } from '../../../shared/src/utils/scrollIntoView';
import { TG_URL, PRACTICE_BOOKING_URL } from './landing/constants';
import { glueSpaces } from '../../../shared/src/utils/typo';
import { isPracticeHost } from '../utils/domainChrome';
import { useTheme } from '../components/landing-kit-hooks';
import { BookingEntry } from './landing/BookingEntry';
import { trackGoalOnce } from '../lib/metrika';
import { useLandingGoals } from './landing/useLandingGoals';
import { useHashJump } from './landing/useHashJump';
import { useSessionPrice } from './landing/useSessionPrice';
import { PlaqueRows } from './landing/plaqueRows';
import { rowForHash } from './landing/plaqueMeta';
import '../styles/plaque-fonts.css';
import '../styles/plaque.css';
import '../styles/plaque-form.css';

// Главная визитки, вид «Табличка на двери»: таблица из восьми раскрывающихся строк, запись, футер.
// Бренд остальных страниц визитки — PracticeBrand (.landing-personal-brand); токены этой страницы — .plaque.
export function LandingPage() {
  useLandingGoals();
  useHashJump();
  const price = useSessionPrice();
  const { theme, toggle: toggleTheme } = useTheme(true);
  const [open, setOpen] = useState<Set<string>>(() => {
    const id = rowForHash(window.location.hash.slice(1));
    return new Set(id ? [id] : []);
  });
  const [photo, setPhoto] = useState('/gregory.jpg');
  useEffect(() => { api.getSiteContent().then((c) => { if (c.heroPhoto) setPhoto(c.heroPhoto); }).catch(() => {}); }, []);
  useEffect(() => {
    const onHash = () => {
      const id = rowForHash(window.location.hash.slice(1));
      if (id) setOpen((s) => new Set(s).add(id));
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const toggle = (id: string) => setOpen((s) => {
    const next = new Set(s);
    if (!next.delete(id)) next.add(id);
    return next;
  });

  // Запись живёт на сайте практики: на kotlarewski скроллим к форме, на остальных хостах уводим туда.
  const book = useCallback((e: React.MouseEvent) => {
    trackGoalOnce('booking_start');
    e.preventDefault();
    if (isPracticeHost()) scrollIntoViewSafe(document.getElementById('booking'), { block: 'start' });
    else window.location.href = PRACTICE_BOOKING_URL;
  }, []);

  return (
    <div className="plaque" style={{ flex: '1 1 0%', minWidth: 0, alignSelf: 'flex-start' }}>
      <header className="pq-top">
        <span>kotlarewski.gr</span>
        <nav aria-label="Разделы">
          <button type="button" aria-label="Переключить тему" onClick={toggleTheme}>{theme === 'dark' ? 'Светлая' : 'Тёмная'}</button>
          <a href="/articles">Статьи</a>
          <a href={TG_URL} target="_blank" rel="noopener noreferrer">Telegram</a>
          <a href="#booking" onClick={book}>Записаться</a>
        </nav>
      </header>
      <h1 className="pq-name">Григорий<br />Котляревский<span className="pq-dot">.</span></h1>
      <div className="pq-rule" />
      <main className="pq-main">
        <div className="pq-col">
          <p className="pq-lead">
            Ко мне приходят, когда один и тот же сценарий <span className="pq-mark">повторяется годами</span> – в отношениях, в самооценке, в тревоге.
          </p>
          <PlaqueRows price={price} open={open} onToggle={toggle} />
          <div className="pq-cta">
            <a className="pq-btn" href="#booking" onClick={book}>Записаться на знакомство</a>
            <span>Отвечаю в течение дня</span>
          </div>
        </div>
        <figure className="pq-photo">
          {/* Не utils/hideOnError: импорт оттуда в главный поток сдвигает чанки CSS (check-css-link-order). */}
          <img src={photo} alt="Григорий Котляревский" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          <figcaption>Принимаю онлайн. Камера включена, чай – на ваше усмотрение.</figcaption>
        </figure>
      </main>
      <section id="booking" className="pq-book">
        <h2>Запись</h2>
        <div className="pq-book-body">
          <p className="pq-book-lead">{glueSpaces('Напишите пару слов о себе и как с вами связаться – отвечу в течение дня, и мы договоримся о времени.')}</p>
          <BookingEntry />
        </div>
      </section>
      <footer className="pq-foot">
        <span>Григорий Котляревский. Работаю в подходе схема-терапия, онлайн.</span>
        <span><a href="/articles">Статьи</a> · <a href="/privacy">Политика конфиденциальности</a></span>
      </footer>
    </div>
  );
}
