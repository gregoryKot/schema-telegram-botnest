import type { TherapyClientSummary } from '../../api';
import { upcomingSession } from '../../../../shared/src/therapy/upcomingSession';
import { calcTherapyDuration, isActiveToday, nextSessionLabel } from './clientSheetHelpers';
import { clientStatus } from './rosterOrder';
import { meetingDaysPhrase } from './meetingDaysPhrase';

/** Строка шапки клиента: «в приложении · по вт и пт · в работе … · активность сегодня · N дн. подряд»; части только из данных.
 *  «Сегодня» — по календарю клиента (isActiveToday, daysSinceActive от сервера), не по дню терапевта (№25). */
export function clientHeaderMeta(client: TherapyClientSummary): string {
  const duration = client.therapyStartDate ? calcTherapyDuration(client.therapyStartDate) : '';
  const status = clientStatus(client); // метка — та же, что в списке клиентов
  return [
    status.inBot && status.label,
    meetingDaysPhrase(client.meetingDays),
    duration && `в работе ${duration}`,
    isActiveToday(client) && 'активность сегодня',
    client.streak > 0 && `${client.streak} дн. подряд`,
  ].filter(Boolean).join(' · ');
}

/** Подпись ближайшей встречи для шапки: прошедшая дата переезжает на ближайший день встреч (как в карточке «Следующая сессия»); встречи нет — null. */
export function clientNextSession(client: TherapyClientSummary): string | null {
  const at = upcomingSession(client.nextSession, client.meetingDays);
  return at ? nextSessionLabel(at) || null : null;
}
