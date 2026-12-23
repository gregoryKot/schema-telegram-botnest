// Продолжение реестра шифрования: бронирование и деньги, контент проекта,
// инфраструктура. Отдельным файлом по правилу №10 (потолок 300 строк).
import { Policy, enc, plain, ID, TOKEN } from './encryption-policy';
import { BROADCAST_FIELD_POLICY } from './encryption-policy.broadcast';
import { INTRO_LEAD_FIELD_POLICY } from './encryption-policy.intro-lead';

export const INFRA_FIELD_POLICY: Record<string, Record<string, Policy>> = {
  AvailabilityRule: { timezone: ID },
  Booking: {
    clientName: enc('src/booking/booking.schema.ts'),
    clientContact: enc('src/booking/booking.schema.ts'),
    clientChannel: plain(
      'перечисление канала связи (telegram/whatsapp/email), не персональные данные — показывается в админке и уведомлениях',
    ),
    message: enc('src/booking/booking.schema.ts'),
    cancelToken: TOKEN,
    meetingUrl: enc('src/booking/booking.schema.ts'),
    calDavUid: ID,
    source: plain(
      'страница + referrer при брони — структурная атрибуция лида, не PII',
    ),
    clientTimeZone: plain('IANA-идентификатор пояса посетителя, не текст'),
    currency: plain('код валюты цены (RUB/ILS/EUR/USD), не PII'),
    pdConsentDoc: plain(
      'идентификатор принятого согласия на ПДн (путь страницы) — не PII',
    ),
  },
  ClientMeeting: {
    clientKey: plain('HMAC контакта с серверным ключом — псевдоним'),
    meetingUrl: enc('src/booking/client-meeting-room.ts'),
    zoomMeetingId: ID,
  },
  BookingSetting: {
    key: ID,
    value: plain('настройки модуля записи (цены и т.п.)'),
  },
  Donation: {
    source: ID,
    email: enc('src/donation/donation.service.ts'),
    comment: enc('src/donation/donation.service.ts'),
  },
  Subscription: {
    period: ID,
    email: enc('src/subscription/subscription.service.ts'),
    cancelToken: TOKEN,
  },
  Article: {
    slug: ID,
    title: plain('публичный контент сайта'),
    description: plain('публичный контент сайта'),
    content: plain('публичный контент сайта'),
    diagramKey: ID,
  },
  HealthyAdultPhrase: { text: plain('контент проекта, не данные юзера') },
  HealthyAdultPost: {
    text: plain('контент проекта, не данные юзера'),
    source: plain('контент проекта, не данные юзера'),
  },
  ChannelDelivery: {
    source: plain('слот публикации: утро/вечер/вручную/проверка'),
    platform: plain('ключ площадки: telegram/vk/max'),
    destination: plain('id канала проекта, не пользовательские данные'),
    reason: plain(
      'текст ошибки площадки — техническая диагностика, не данные юзера',
    ),
    text: plain('фраза канала — контент проекта, не данные юзера'),
  },
  CronLease: {
    name: plain('имя расписания (midnightPlanner и т.п.), не данные юзера'),
    instanceId: plain('HOSTNAME инстанса, забравшего прогон'),
  },
  ProcessLife: { id: plain('HOSTNAME процесса и время старта, без юзера') },
  ...BROADCAST_FIELD_POLICY,
  ...INTRO_LEAD_FIELD_POLICY,
};
