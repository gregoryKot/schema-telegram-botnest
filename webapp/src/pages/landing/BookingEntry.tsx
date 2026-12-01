import { lazy, Suspense, useState } from 'react';
import { linkBtn } from '../../components/booking/linkButtonStyle';
import { SlotsLoadingNote } from '../../components/booking/SlotsLoadingNote';
import { trackGoalOnce } from '../../lib/metrika';
import { BookingForm } from './BookingForm';
import { TG_URL } from './constants';
import { OPERATOR_EMAIL } from '../../legal/operator';

// Лениво: пикер слотов (и его экраны оплаты/результата) не нужен, пока
// посетитель не открыл расписание — в главный чанк сайта он не попадает.
const BookingPicker = lazy(() => import('../../components/BookingPicker').then((m) => ({ default: m.BookingPicker })));

function NoSlotsNote({ onWrite }: { onWrite: () => void }) {
  return (
    <p style={{ fontSize: 15, color: 'var(--text-sub)', lineHeight: 1.7, margin: 0 }}>
      Открытого времени сейчас нет. Напишите мне – подберём вместе.{' '}
      <button type="button" onClick={onWrite} style={linkBtn}>Написать →</button>
    </p>
  );
}

/**
 * Запись на визитке: по умолчанию только простая форма «напишите мне», чтобы
 * заявка не терялась на выборе времени. Расписание слотов не смонтировано
 * (и /api/booking/slots не запрашивается), пока посетитель сам его не откроет.
 */
export function BookingEntry() {
  const [mode, setMode] = useState<'write' | 'slots'>('write');

  if (mode === 'slots') {
    const toWrite = () => setMode('write');
    return (
      <Suspense fallback={<SlotsLoadingNote />}>
        <BookingPicker onWriteInstead={toWrite} fallback={<NoSlotsNote onWrite={toWrite} />} />
      </Suspense>
    );
  }

  return (
    <>
      <BookingForm />
      <p style={{ fontSize: 18, lineHeight: 1.45, margin: '28px 0 0' }}>
        Или сразу в Telegram: <a href={TG_URL} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 700 }}>@kotlarewski</a>{' '}
        или на почту <a href={`mailto:${OPERATOR_EMAIL}`} className="bk-link" style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}>{OPERATOR_EMAIL}</a>.
      </p>
      <p style={{ fontSize: 18, lineHeight: 1.45, margin: '12px 0 0' }}>
        Хотите выбрать время сразу?{' '}
        <button type="button" className="bk-link" style={linkBtn} onClick={() => { trackGoalOnce('booking_schedule_open'); setMode('slots'); }}>Открыть расписание →</button>
      </p>
    </>
  );
}
