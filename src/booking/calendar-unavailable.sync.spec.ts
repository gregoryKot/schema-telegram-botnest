// Код ответа 503 «календарь недоступен» живёт и на бэке, и во shared (правило №4).
import { readFileSync } from 'fs';
import { join } from 'path';
import { CALENDAR_UNAVAILABLE } from './calendar-unavailable';

const shared = readFileSync(
  join(
    __dirname,
    '..',
    '..',
    'shared',
    'src',
    'booking',
    'calendarUnavailable.ts',
  ),
  'utf8',
);

describe('calendar-unavailable: код совпадает со shared', () => {
  it('CALENDAR_UNAVAILABLE', () => {
    expect(shared).toContain(
      `CALENDAR_UNAVAILABLE = '${CALENDAR_UNAVAILABLE}'`,
    );
  });
});
