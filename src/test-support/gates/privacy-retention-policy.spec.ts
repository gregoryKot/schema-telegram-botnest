// Сроки из главы 6 политики (webapp/src/pages/privacy/retention.ts) обязаны
// совпадать с тем, что удаляют ночные чистки бэкенда (правило №4).
import { readFileSync } from 'fs';
import { join, resolve } from 'path';
import {
  EVENT_RETENTION_DAYS,
  KEPT_UNTIL_ACCOUNT_DELETION,
} from '../../analytics/analytics-retention';
import { SESSION_RETENTION_DAYS } from '../../infra/session-retention.service';

const ROOT = resolve(__dirname, '..', '..', '..');
const read = (rel: string): string =>
  readFileSync(join(ROOT, rel), 'utf8').replace(/\s+/g, ' ');
const RETENTION = read('webapp/src/pages/privacy/retention.ts');

describe('сроки хранения: чистки бэкенда ↔ глава 6 политики', () => {
  it('статистика: срок AnalyticsEvent и единственное исключение — выгрузка данных', () => {
    expect(RETENTION).toContain(
      `'${EVENT_RETENTION_DAYS} дней; отметка о выгрузке`,
    );
    expect(KEPT_UNTIL_ACCOUNT_DELETION).toEqual(['data_export']);
  });

  it('сессии входа: срок WebSession после выхода или истечения', () => {
    expect(RETENTION).toContain(
      `'До ${SESSION_RETENTION_DAYS} дней после выхода, отзыва или истечения сессии`,
    );
  });

  it('контрольный образец: другой срок в тексте не проходит', () => {
    expect(RETENTION).not.toContain(
      `'${EVENT_RETENTION_DAYS + 1} дней; отметка`,
    );
  });
});
