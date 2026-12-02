import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PaperOutcome } from '../../components/paper/PaperOutcome';
import { trackConfirmResult } from './loginConfirmTracking';

// Исход «код не найден» сверки входа (AuthConfirmPage): билет истёк, использован или сессии нет (PaperOutcome `wait`),
// ведём в приложение; текст безличный — экран вне AddressFormProvider. Показ — событие для /stats (тупик был не виден).
export function TicketNotFound() {
  useEffect(() => trackConfirmResult('notfound'), []);
  return (
    <PaperOutcome outcome="wait" title="Код не найден" lead="Возможно, времени прошло слишком много или код уже использован. Вход в приложении можно начать заново.">
      <ToAppLink />
    </PaperOutcome>
  );
}

/** «В приложение» — общий выход с экранов-исходов сверки билета (залитая кнопка листа исхода). */
export function ToAppLink() {
  return <Link className="ds-btn ds-btn--lg pa-outcome-action" to="/today" replace>В приложение</Link>;
}
