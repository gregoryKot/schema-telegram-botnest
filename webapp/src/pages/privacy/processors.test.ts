// Перечень получателей данных: у каждого есть имя, назначение и состав
// данных (политика не должна называть сервис «в никуда»).
import { describe, it, expect } from 'vitest';
import {
  DOMESTIC_PROCESSORS, FOREIGN_PROCESSORS, MEETING_NOTE, METRIKA_PROCESSOR,
  OBJECT_STORAGE_PROCESSOR, POSTBOX_PROCESSOR, PUSH_NOTE, processorLine,
} from './processors';
import { MAX_PROCESSOR, VK_ID_PROCESSOR, YANDEX_ID_PROCESSOR } from './loginProcessors';
import { CONSENT_VERSION } from '../../../../shared/src/onboarding/consents';

describe('processors', () => {
  // Глава 12: новый получатель — существенное изменение, приложение спрашивает согласие
  // заново. Сменился перечень — подними CONSENT_VERSION и обнови пин.
  it('перечень получателей сменился — сменилась и редакция согласия', () => {
    const names = [...FOREIGN_PROCESSORS, ...DOMESTIC_PROCESSORS, METRIKA_PROCESSOR].map((p) => p.name.split(' (')[0]);
    expect({ consent: CONSENT_VERSION, names }).toEqual({
      consent: '2026-11-30',
      names: ['Telegram', 'Yandex Cloud Postbox', 'Yandex Object Storage', 'Яндекс ID', 'VK ID', 'Мессенджер MAX', 'Яндекс Метрика'],
    });
  });

  it('у каждого получателя заполнены имя, назначение и данные', () => {
    for (const p of [...FOREIGN_PROCESSORS, ...DOMESTIC_PROCESSORS, METRIKA_PROCESSOR]) {
      expect(p.name.length).toBeGreaterThan(3);
      expect(p.purpose.length).toBeGreaterThan(10);
      expect(p.data.length).toBeGreaterThan(5);
    }
  });

  it('иностранные получатели — ровно Telegram', () => {
    expect(FOREIGN_PROCESSORS.map((p) => p.name.split(' (')[0])).toEqual(['Telegram']);
  });

  it('Cloudflare и R2 нигде нет: копии базы остаются в России', () => {
    const all = JSON.stringify([FOREIGN_PROCESSORS, DOMESTIC_PROCESSORS, METRIKA_PROCESSOR, MEETING_NOTE]);
    expect(all).not.toMatch(/cloudflare|\bR2\b/i);
    expect(OBJECT_STORAGE_PROCESSOR.data).toContain('не дольше 30 дней');
  });

  // Запрос РКН №08-1063539 (2026-11): письма шлёт российский Yandex Cloud
  // Postbox (src/infra/postbox-mail.ts), за рубеж они больше не уходят —
  // Resend нет ни среди иностранных, ни среди российских, ни в оговорках.
  it('Resend нет нигде', () => {
    const all = JSON.stringify([FOREIGN_PROCESSORS, DOMESTIC_PROCESSORS, METRIKA_PROCESSOR, MEETING_NOTE]);
    expect(all).not.toMatch(/resend|plus five five/i);
  });

  it('российские получатели — Postbox, Object Storage и все способы входа: Яндекс ID, VK ID, MAX', () => {
    expect(DOMESTIC_PROCESSORS).toEqual([
      POSTBOX_PROCESSOR, OBJECT_STORAGE_PROCESSOR, YANDEX_ID_PROCESSOR, VK_ID_PROCESSOR, MAX_PROCESSOR,
    ]);
    expect(DOMESTIC_PROCESSORS.map((p) => p.name)).toEqual([
      'Yandex Cloud Postbox (ООО «Яндекс.Облако»)',
      'Yandex Object Storage (ООО «Яндекс.Облако»)',
      'Яндекс ID (ООО «Яндекс»)',
      'VK ID (ООО «ВК»)',
      'Мессенджер MAX (ООО «МАХ»)',
    ]);
  });

  it('Postbox: письма привязки и безопасности, уведомления о записи; уходит почта, для записи — имя, контакт и время', () => {
    expect(POSTBOX_PROCESSOR.purpose).toContain('подтверждение привязки адреса к аккаунту и уведомления о безопасности аккаунта');
    expect(POSTBOX_PROCESSOR.purpose).not.toMatch(/для входа/);
    expect(POSTBOX_PROCESSOR.purpose).toContain('уведомления Оператору о новых записях на консультацию');
    expect(POSTBOX_PROCESSOR.data).toBe('адрес электронной почты пользователя; для записи – имя, контакт и время встречи');
  });

  it('Яндекс ID: только у выбравших этот вход; названо, что узнаёт сервис и что получает Оператор', () => {
    expect(YANDEX_ID_PROCESSOR.purpose).toContain('только у тех, кто сам выбирает этот способ входа');
    expect(YANDEX_ID_PROCESSOR.data).toContain('сервис узнаёт о входе на сайт Оператора');
    expect(YANDEX_ID_PROCESSOR.data).toContain('идентификатор аккаунта, адрес электронной почты и имя');
  });

  // Запрос РКН №08-1063539 (2026-11). Событие календаря и комната Zoom
  // обезличены (src/booking/caldav-owner-event.ts, ZOOM_TOPIC): персональные
  // данные туда не передаются — получателями они не числятся, но политика
  // честно говорит, что встреча идёт в Zoom и клиент подключается сам.
  it('iCloud и Zoom — не получатели данных; о них сказано отдельной фразой', () => {
    expect(JSON.stringify(FOREIGN_PROCESSORS)).not.toMatch(/icloud|apple|zoom/i);
    expect(MEETING_NOTE).toContain('Zoom');
    expect(MEETING_NOTE).toContain('общим названием «Сессия»');
    expect(MEETING_NOTE).toContain('клиент подключается по ссылке сам');
    // Длительность — тоже: ownerEventFor кладёт в событие durationMin.
    expect(MEETING_NOTE).toContain('только время, длительность и вид записи');
  });

  // Тот же запрос: Jitsi — запасная комната вместо Zoom (src/booking/meeting-jitsi.ts),
  // web push — сервисы из src/push/push-endpoint.ts, шифрование web-push по RFC 8291.
  it('глава 7 говорит о Jitsi и web push: данные клиента не уходят или зашифрованы', () => {
    expect(MEETING_NOTE).toContain('Jitsi Meet (meet.jit.si)');
    expect(MEETING_NOTE).toContain('комната получает случайное название, не связанное с именем или контактом клиента');
    expect(PUSH_NOTE).toContain('push-сервисы браузеров – Google, Apple, Mozilla и Microsoft');
    expect(PUSH_NOTE).toContain('шифруется ключом браузера пользователя до отправки (aes128gcm, RFC 8291)');
    expect(PUSH_NOTE).toContain('только адрес подписки, который сам выдал браузеру, и зашифрованный пакет');
    expect(JSON.stringify(FOREIGN_PROCESSORS)).not.toMatch(/jitsi|push/i);
  });

  // Тот же запрос: вход через Telegram на сайте убран — Telegram остаётся
  // получателем как бот, приложение внутри Telegram и уведомления.
  it('Telegram: бот, приложение внутри Telegram и уведомления; не вход на сайт', () => {
    const tg = FOREIGN_PROCESSORS.find((p) => p.name.startsWith('Telegram'))!;
    expect(tg.purpose).toContain('внутри Telegram');
    expect(tg.purpose).toContain('для входа на сайт не используется');
  });

  // #1135: в Telegram не уходят данные о состоянии, тексты пользователя и PII из заявок.
  it('Telegram: без данных о состоянии и текстов пользователя', () => {
    const tg = FOREIGN_PROCESSORS.find((p) => p.name.startsWith('Telegram'))!;
    expect(tg.data).toContain('без оценок состояния, дневниковых записей, ответов на опросники');
    expect(tg.data).toContain('без имени, контактов, текста обращения и IP-адреса');
  });

  // Бот подтверждает только объединение (src/telegram/telegram.link.service.ts); ссылка на комнату —
  // только в карточке брони Оператору (src/booking/booking-owner-card.ts), уведомления безопасности — src/auth/security-notice.texts.ts.
  it('Telegram: подтверждение объединения, а не входа; ссылка на комнату — только Оператору; уведомления безопасности', () => {
    const tg = FOREIGN_PROCESSORS.find((p) => p.name.startsWith('Telegram'))!;
    const [toUser, toOperator = ''] = tg.data.split('в сообщениях бота Оператору');
    expect(tg.data).toContain('при подтверждении объединения аккаунтов');
    expect(tg.data).not.toMatch(/подтверждении входа/);
    expect(toOperator).toContain('ссылка на комнату видеовстречи');
    expect(toUser).not.toMatch(/комнат/);
    // security_notice уходит в Telegram и о почте для писем (emailNoticeText в security-notice.texts.ts).
    expect(tg.data).toContain('сообщения о привязке или отвязке способа входа или почты для писем и о подборе кода двухфакторной защиты');
  });

  // На сайт входят и через MAX: билет подтверждают в мини-приложении (src/auth/login-ticket/site-login.ts).
  it('MAX: приложение внутри MAX и вход на сайт через MAX', () => {
    expect(MAX_PROCESSOR.purpose).toContain('работа приложения и бота внутри MAX');
    expect(MAX_PROCESSOR.purpose).toContain('вход на сайт через MAX, который подтверждается в приложении внутри MAX');
    expect(MAX_PROCESSOR.data).toContain('идентификатор пользователя MAX и имя');
    // Текст боту читает детекция (src/max/max-inbound.service.ts), нигде не пишется.
    expect(MAX_PROCESSOR.data).toContain('Оператором не сохраняется');
  });

  // Вход через Google убран (2026-11, запрос РКН №08-1063539): получателя нет.
  it('Google среди получателей нет', () => {
    expect(JSON.stringify(FOREIGN_PROCESSORS)).not.toMatch(/google/i);
  });

  it('Яндекс не в иностранных — Метрика, Postbox и Яндекс ID российские', () => {
    expect(FOREIGN_PROCESSORS.some((p) => /Яндекс|Yandex/i.test(p.name))).toBe(false);
  });

  it('processorLine склеивает имя, назначение и данные', () => {
    expect(processorLine({ name: 'A', purpose: 'зачем', data: 'что' })).toBe('A – зачем (что)');
  });
});
