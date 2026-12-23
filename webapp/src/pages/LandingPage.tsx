import { useState, useEffect, useCallback } from 'react';
import { useAsyncData } from '../hooks/useAsyncData';
import { api } from '../api';
import { scrollIntoViewSafe } from '../../../shared/src/utils/scrollIntoView';
import { PRACTICE_BOOKING_URL } from './landing/constants';
import { PRACTICE_NAME, PRACTICE_LEAD, PRACTICE_CTA_NOTE } from '../../../src/practice-landing.content';
import { glueSpaces } from '../../../shared/src/utils/typo';
import { isPracticeHost } from '../utils/domainChrome';
import { PlaqueFrame } from './landing/PlaqueShell';
import { BookingEntry } from './landing/BookingEntry';
import { trackGoalOnce } from '../lib/metrika';
import { useLandingGoals } from './landing/useLandingGoals';
import { useHashJump } from './landing/useHashJump';
import { useSessionPrice } from './landing/useSessionPrice';
import { PlaqueRows } from './landing/plaqueRows';
import { toggleRow } from './landing/toggleRow';
import { AUTHOR_PHOTO, PlaquePhoto } from './landing/PlaquePhoto';
import { rowForHash } from './landing/plaqueMeta';

// Главная визитки, вид «Табличка на двери»: таблица из восьми раскрывающихся строк, запись, футер.
// Оболочка (токены .plaque, шапка, футер) общая с остальными страницами визитки — PlaqueFrame; статьи — под PracticeBrand.
export function LandingPage() {
  useLandingGoals();
  useHashJump();
  const price = useSessionPrice();
  const [open, setOpen] = useState<Set<string>>(() => {
    const id = rowForHash(window.location.hash.slice(1));
    return new Set(id ? [id] : []);
  });
  // Запись скрыта, пока человек не нажал «Записаться» (или не пришёл по ссылке с #booking); bookTick — «прокрути и поставь фокус».
  const [bookingOpen, setBookingOpen] = useState(() => window.location.hash === '#booking');
  const [bookTick, setBookTick] = useState(0);
  const { data: photo } = useAsyncData(useCallback(() => api.getSiteContent().then((c) => c.heroPhoto || AUTHOR_PHOTO), []), AUTHOR_PHOTO);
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

  const toggle = (id: string) => setOpen((s) => toggleRow(s, id));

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
    <PlaqueFrame booking={{ onBook: book, open: bookingOpen }}>
      <h1 className="pq-name">{PRACTICE_NAME[0]}<br />{PRACTICE_NAME[1]}<span className="pq-dot">.</span></h1>
      <div className="pq-rule" />
      <main className="pq-main">
        <div className="pq-col">
          <p className="pq-lead">
            {PRACTICE_LEAD.before}<span className="pq-mark">{PRACTICE_LEAD.mark}</span>{PRACTICE_LEAD.after}
          </p>
          <PlaqueRows price={price} open={open} onToggle={toggle} />
          <div className="pq-cta">
            <button type="button" className="pq-btn" aria-controls="booking" aria-expanded={bookingOpen} onClick={book}>Записаться на знакомство</button>
            <span>{PRACTICE_CTA_NOTE}</span>
          </div>
          <section id="booking" className="pq-book" hidden={!bookingOpen}>
            <h2>Запись</h2>
            <p className="pq-book-lead">{glueSpaces('Напишите пару слов о себе и как с вами связаться – отвечу в течение дня, и мы договоримся о времени.')}</p>
            <BookingEntry />
          </section>
        </div>
        <PlaquePhoto photo={photo} />
      </main>
    </PlaqueFrame>
  );
}
