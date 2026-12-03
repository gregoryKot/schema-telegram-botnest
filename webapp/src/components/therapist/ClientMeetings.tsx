import { useState } from 'react';
import type { TherapyClientSummary } from '../../api';
import { NextSessionCard, StartDateCard } from './ClientSessionInfoCards';
import { MeetingDaysCard } from './MeetingDaysCard';
import type { ClientDetail } from './clientSheetTypes';
import { meetingsEmpty } from './clientMeetingsModel';

interface Props { selectedClient: TherapyClientSummary; detail: ClientDetail }

/** «Встречи» сайдбара «Обзора»: три строки ключ-значение (#2047). Пока ничего не задано — одна строка
 *  «Встречи не настроены · Указать» вместо трёх «не указано»; «Указать» раскрывает строки с открытой датой сессии. */
export function ClientMeetings({ selectedClient, detail }: Props) {
  const [opened, setOpened] = useState(false);
  if (meetingsEmpty(selectedClient) && !opened) {
    return (
      <section className="pp-block pp-block--note tk-meet">
        <div className="tk-meet-row tk-link-row">
          <span className="tk-meet-none">Встречи не настроены</span>
          <button className="ds-link" onClick={() => { setOpened(true); detail.setLocalNextSession(''); detail.setEditingNextSession(true); }}>Указать →</button>
        </div>
      </section>
    );
  }
  return (
    <section className="pp-block pp-block--note tk-meet">
      <h2 className="ds-label">Встречи</h2>
      <NextSessionCard selectedClient={selectedClient} detail={detail} />
      <MeetingDaysCard selectedClient={selectedClient} detail={detail} />
      <StartDateCard selectedClient={selectedClient} detail={detail} />
    </section>
  );
}
