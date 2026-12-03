import type { TherapyClientSummary } from '../../api';
import { NextSessionCard, StartDateCard } from './ClientSessionInfoCards';
import { MeetingDaysCard } from './MeetingDaysCard';
import type { ClientDetail } from './clientSheetTypes';

/** Тело редактора «Встреч» в шапке (#2047): три строки ключ-значение — следующая сессия, дни встреч, начало терапии. */
export function ClientMeetings({ selectedClient, detail }: { selectedClient: TherapyClientSummary; detail: ClientDetail }) {
  return (
    <section className="tk-meet" aria-label="Встречи">
      <NextSessionCard selectedClient={selectedClient} detail={detail} />
      <MeetingDaysCard selectedClient={selectedClient} detail={detail} />
      <StartDateCard selectedClient={selectedClient} detail={detail} />
    </section>
  );
}
