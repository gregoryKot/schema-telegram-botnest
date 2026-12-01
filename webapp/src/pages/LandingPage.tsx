import { useState, useEffect } from 'react';
import { api } from '../api';
import { scrollIntoViewSafe } from '../../../shared/src/utils/scrollIntoView';
import { PRACTICE_BOOKING_URL } from './landing/constants';
import { glueSpaces } from '../../../shared/src/utils/typo';
import { isPracticeHost } from '../utils/domainChrome';
import { useTheme } from '../components/landing-kit-hooks';
import { useIsMobile } from '../components/useIsMobile';
import { PlaqueHeader, PlaqueFooter } from './landing/PlaqueChrome';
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
  const phone = useIsMobile();
  // Запись скрыта, пока человек не нажал «Записаться» (или не пришёл по ссылке с #booking); bookTick — «прокрути и поставь фокус».
  const [bookingOpen, setBookingOpen] = useState(() => window.location.hash === '#booking');
  const [bookTick, setBookTick] = useState(0);
  const [photo, setPhoto] = useState('/gregory.jpg');
  useEffect(() => { api.getSiteContent().then((c) => { if (c.heroPhoto) setPhoto(c.heroPhoto); }).catch(() => {}); }, []);
  useEffect(() => {
    const onHash = () => {
      const hash = window.location.hash.slice(1);
      const id = rowForHash(hash);
      if (id) setOpen((s) => new Set(s).add(id));
      if (hash === 'booking') { setBookingOpen(true); setBookTick((t) => t + 1); }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const toggle = (id: string) => setOpen((s) => {
    const next = new Set(s);
    if (!next.delete(id)) next.add(id);
    return next;
  });

  useEffect(() => {
    if (!bookTick) return;
    scrollIntoViewSafe(document.getElementById('booking'), { block: 'start' });
    document.getElementById('booking-name')?.focus({ preventScroll: true });
  }, [bookTick]);

  // Запись живёт на сайте практики: на kotlarewski раскрываем форму, на остальных хостах уводим туда.
  const book = () => {
    trackGoalOnce('booking_start');
    if (!isPracticeHost()) { window.location.href = PRACTICE_BOOKING_URL; return; }
    setBookingOpen(true);
    setBookTick((t) => t + 1);
  };

  return (
    <div className="plaque" style={{ flex: '1 1 0%', minWidth: 0, alignSelf: 'flex-start' }}>
      <PlaqueHeader phone={phone} theme={theme} onToggleTheme={toggleTheme} onBook={book} open={bookingOpen} />
      <h1 className="pq-name">Григорий<br />Котляревский<span className="pq-dot">.</span></h1>
      <div className="pq-rule" />
      <main className="pq-main">
        <div className="pq-col">
          <p className="pq-lead">
            Ко мне приходят, когда один и тот же сценарий <span className="pq-mark">повторяется годами</span> – в отношениях, в самооценке, в тревоге.
          </p>
          <PlaqueRows price={price} open={open} onToggle={toggle} />
          <div className="pq-cta">
            <button type="button" className="pq-btn" aria-controls="booking" aria-expanded={bookingOpen} onClick={book}>Записаться на знакомство</button>
            <span>Первая встреча – бесплатно, 15 минут. Отвечаю в течение дня</span>
          </div>
          <section id="booking" className="pq-book" hidden={!bookingOpen}>
            <h2>Запись</h2>
            <p className="pq-book-lead">{glueSpaces('Напишите пару слов о себе и как с вами связаться – отвечу в течение дня, и мы договоримся о времени.')}</p>
            <BookingEntry />
          </section>
        </div>
        <figure className="pq-photo">
          {/* Не utils/hideOnError: импорт оттуда в главный поток сдвигает чанки CSS (check-css-link-order). */}
          <img src={photo} alt="Григорий Котляревский" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          <figcaption>Принимаю онлайн. Камера включена, чай – на ваше усмотрение.</figcaption>
        </figure>
      </main>
      <PlaqueFooter phone={phone} theme={theme} onToggleTheme={toggleTheme} />
    </div>
  );
}
