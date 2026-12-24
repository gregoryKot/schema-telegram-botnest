import { formatFormerClientsMetrics } from './former-clients-metrics.format';

describe('formatFormerClientsMetrics', () => {
  it('пустая БД — человеческая строка, не 0/NaN/мусор', () => {
    const text = formatFormerClientsMetrics({ open30: 0, therapists30: 0 });
    expect(text).toContain('<b>Бывшие клиенты терапевта</b> (за месяц)');
    expect(text).toContain('Пока никто из терапевтов не открывал записи');
    expect(text).not.toMatch(/NaN|undefined|\b0 раз/);
  });

  it('с данными — сколько раз и сколько терапевтов', () => {
    const text = formatFormerClientsMetrics({ open30: 4, therapists30: 2 });
    expect(text).toContain('ушедших клиентах 4 раз, терапевтов: 2');
    expect(text).not.toContain('Пока никто');
  });
});
