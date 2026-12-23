import { lazy, Suspense, useEffect } from 'react';
import { backLink, h1, page, sub } from '../components/booking/bookingPageStyles';
import { SlotsLoadingNote } from '../components/booking/SlotsLoadingNote';
import { TelegramWriteNote } from '../components/booking/TelegramWriteNote';
import { useNoIndex } from '../hooks/useNoIndex';
import { trackGoalOnce } from '../lib/metrika';
import { siteTitleSuffix } from '../utils/domainChrome';

// Лениво, как на лендинге: пикер с экранами оплаты не нужен в главном чанке сайта.
const BookingPicker = lazy(() => import('../components/BookingPicker').then((m) => ({ default: m.BookingPicker })));

/**
 * Постоянная ссылка для клиентов практики (kotlarewski.gr/book): расписание
 * открыто сразу, без формы «напишите мне» и без кнопки «Открыть расписание»;
 * формат один — сессия 50 минут, без переключателя, а после выбора времени
 * только имя, контакт и оферта — без «Запроса» и «повторной встречи» (решение
 * владельца 2026-10-06/07: ссылку получают уже знакомые клиенты, знакомство и
 * описание проблемы им не нужны).
 * Узкая версия «Расписания для клиента» (#546) — без входа и аккаунта.
 */
export function BookingLinkPage() {
  useNoIndex();
  useEffect(() => {
    document.title = `Выберите удобное время | ${siteTitleSuffix()}`;
    trackGoalOnce('booking_link_open');
  }, []);
  return (
    <div style={{ ...page, alignItems: 'flex-start' }}>
      <div style={{ width: '100%', maxWidth: 640 }}>
        <h1 style={h1}>Выберите удобное время</h1>
        <p style={sub}>
          Сессия 50 минут. Время подтверждается после оплаты, ссылку на видеовстречу пришлю на контакт, который вы укажете.
        </p>
        <Suspense fallback={<SlotsLoadingNote formats={false} />}>
          <BookingPicker lockedType="SESSION_50" compact fallback={<TelegramWriteNote lead="Открытого времени сейчас нет." />} />
        </Suspense>
        <div style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--line)' }}>
          <TelegramWriteNote lead="Не нашли время?" />
        </div>
        <a href="/" style={backLink}>← На главную</a>
      </div>
    </div>
  );
}
