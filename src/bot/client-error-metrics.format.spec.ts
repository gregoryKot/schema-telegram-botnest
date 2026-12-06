// Форматтер блока «Поломки на клиенте» для /stats. Пустое состояние проверяем
// обязательно (правило №8): на чистой БД отчёт не должен пугать нулями и
// «NaN», а когда авария реально идёт — обязан говорить прямо, и раздел
// «вход» не должен теряться среди остальных.
import { formatClientErrorMetrics } from './client-error-metrics.format';
import type { ClientErrorMetrics } from './client-error-metrics.format';

const empty: ClientErrorMetrics = {
  totalDay: 0,
  totalWeek: 0,
  authDay: 0,
  authWeek: 0,
  bySection: {
    login: 0,
    today: 0,
    diary: 0,
    schemas: 0,
    practice: 0,
    profile: 0,
    help: 0,
    cabinet: 0,
    booking: 0,
    assets: 0,
    subscription: 0,
    other: 0,
  },
  bySource: { webapp: 0, miniapp: 0 },
  repeatsWeek: 0,
  unloggedWeek: 0,
  oursDay: 0,
  oursWeek: 0,
  unknownWeek: 0,
  theirsWeek: {
    network: 0,
    timeout: 0,
    http4xx: 0,
    stale_chunk: 0,
    auth_user: 0,
    server_reported: 0,
  },
};

describe('formatClientErrorMetrics', () => {
  it('совсем чистая БД — «отчётов не было», а не «0» голым числом', () => {
    const text = formatClientErrorMetrics(empty);
    expect(text).toContain('ни разу не сообщило');
    expect(text).not.toMatch(/NaN|undefined|:\s*0\b/);
  });

  it('поломки есть, вход не ломался — считает и явно снимает подозрение со входа', () => {
    const text = formatClientErrorMetrics({
      ...empty,
      totalDay: 2,
      totalWeek: 10,
      bySection: { ...empty.bySection, diary: 10 },
      bySource: { webapp: 10, miniapp: 0 },
    });
    expect(text).toContain(
      'Приложение сообщило о поломке: 2 раз за сутки, 10 за неделю.',
    );
    expect(text).toContain('Вход ни разу не ломался на стороне приложения.');
    expect(text).toContain('Дневник — 10');
    expect(text).toContain('сайт — 10');
  });

  it('вход ломается — отдельная явная строка, не теряется среди разделов', () => {
    const text = formatClientErrorMetrics({
      totalDay: 40,
      totalWeek: 90,
      authDay: 35,
      authWeek: 80,
      bySection: { ...empty.bySection, other: 10 },
      bySource: { webapp: 0, miniapp: 90 },
      repeatsWeek: 0,
      unloggedWeek: 0,
      oursDay: 35,
      oursWeek: 80,
      theirsWeek: empty.theirsWeek,
    });
    expect(text).toContain(
      'Вход не срабатывал у пользователя по нашей причине: 35 раз за сутки, 80 за неделю',
    );
    expect(text).toContain(
      'сломан на стороне приложения, а не у конкретного человека',
    );
  });

  it('раздел с нулём в список разделов не попадает', () => {
    const text = formatClientErrorMetrics({
      ...empty,
      totalDay: 0,
      totalWeek: 4,
      bySection: { ...empty.bySection, practice: 4 },
    });
    expect(text).toContain('Практики — 4');
    expect(text).not.toContain('Дневник —');
    expect(text).not.toContain('Помощь —');
  });

  it('разделы сортируются по убыванию — самый частый первым', () => {
    const text = formatClientErrorMetrics({
      ...empty,
      totalWeek: 15,
      bySection: { ...empty.bySection, diary: 2, cabinet: 9, profile: 4 },
    });
    const line = text.split('\n').find((l) => l.startsWith('По разделам'))!;
    expect(line.indexOf('Кабинет')).toBeLessThan(line.indexOf('Профиль'));
    expect(line.indexOf('Профиль')).toBeLessThan(line.indexOf('Дневник'));
  });

  // asset-recovery.js (инцидент 2026-11-04, #928): файл сборки не догрузился —
  // своя строка, а не «другое» вперемешку с незаведёнными экранами.
  it('отчёты о недогруженных файлах сайта — отдельной строкой, а не «другое»', () => {
    const text = formatClientErrorMetrics({
      ...empty,
      totalWeek: 3,
      bySection: { ...empty.bySection, assets: 3 },
    });
    expect(text).toContain('По разделам: Файлы сайта не загрузились — 3.');
    expect(text).not.toContain('другое —');
  });

  // Отказ отмены подписки (useSubscriptionCancel.ts) — своя строка: до 2026-11
  // он оседал в «другое» вместе с незаведёнными экранами.
  it('отказы отмены подписки — строкой «Подписка», а не «другое»', () => {
    const text = formatClientErrorMetrics({
      ...empty,
      totalWeek: 2,
      bySection: { ...empty.bySection, subscription: 2 },
    });
    expect(text).toContain('По разделам: Подписка — 2.');
    expect(text).not.toContain('другое —');
  });

  it('источник без событий (0) не упоминается в строке «Откуда»', () => {
    const text = formatClientErrorMetrics({
      ...empty,
      totalWeek: 5,
      bySection: { ...empty.bySection, other: 5 },
      bySource: { webapp: 0, miniapp: 5 },
    });
    expect(text).toContain('приложение в мессенджере — 5');
    expect(text).not.toContain('сайт —');
  });

  it('чья сторона: наша — сводкой в личку, не наша — по причинам, нули не выводятся', () => {
    const text = formatClientErrorMetrics({
      ...empty,
      totalDay: 3,
      totalWeek: 12,
      oursDay: 1,
      oursWeek: 2,
      theirsWeek: { ...empty.theirsWeek, network: 7, http4xx: 3 },
    });
    expect(text).toContain(
      'На нашей стороне (сводка в личку раз в час): 1 за сутки, 2 за неделю.',
    );
    expect(text).toContain(
      'Не на нашей стороне (личку не будят): 10 за неделю — обрыв сети у пользователя — 7, отказ сервера 4xx — 3.',
    );
    expect(text).not.toContain('таймаут');
    expect(text).not.toContain('причина в отчёте не указана');
  });

  it('доля наших отчётов без причины — с процентом', () => {
    const text = formatClientErrorMetrics({
      ...empty,
      totalDay: 4,
      totalWeek: 4,
      oursDay: 4,
      oursWeek: 4,
      unknownWeek: 1,
    });
    expect(text).toContain(
      'Из них причина в отчёте не указана: 1 (25%) — сайт не сказал, сеть это или поломка.',
    );
  });

  it('язык простой: без англицизмов и служебных имён события', () => {
    const text = formatClientErrorMetrics({
      ...empty,
      totalDay: 1,
      totalWeek: 3,
      bySection: { ...empty.bySection, other: 3 },
    });
    expect(text).not.toMatch(/client_error|meta\.|event/i);
  });
  describe('шквал отчётов (повторы и общий потолок)', () => {
    const withReports = { ...empty, totalDay: 3, totalWeek: 3 };

    it('без повторов и потолка этих строк в отчёте нет', () => {
      const text = formatClientErrorMetrics(withReports);
      expect(text).not.toContain('Повторные отчёты');
      expect(text).not.toContain('общего потолка');
    });

    it('повторы с одного устройства — отдельная строка простыми словами', () => {
      const text = formatClientErrorMetrics({
        ...withReports,
        repeatsWeek: 19,
      });
      expect(text).toContain(
        'Повторные отчёты с одного устройства: 19 за неделю — ' +
          'подробности записаны один раз, остальные только посчитаны.',
      );
      expect(text).not.toContain('общего потолка');
    });

    it('подробности не записаны из-за потолка — строка «похоже на залив»', () => {
      const text = formatClientErrorMetrics({
        ...withReports,
        unloggedWeek: 5,
      });
      expect(text).toContain(
        'Подробности не записаны из-за общего потолка: 5 — похоже на залив.',
      );
      expect(text).not.toContain('Повторные отчёты');
    });

    it('чистая БД: строк про шквал нет, NaN/undefined не появляются', () => {
      const text = formatClientErrorMetrics(empty);
      expect(text).not.toMatch(/NaN|undefined/);
      expect(text).not.toContain('Повторные отчёты');
    });
  });
});
