import { readFileSync } from 'fs';
import { join } from 'path';
import { parseIcsBusy } from './google-ics-busy';

const FEED = readFileSync(
  join(__dirname, '../../test/fixtures/recorded/google-calendar-ics-feed.ics'),
  'utf8',
);
const d = (s: string) => new Date(s);
const iso = (r: ReturnType<typeof parseIcsBusy>) =>
  r.intervals
    .map((i) => `${i.start.toISOString()}..${i.end.toISOString()}`)
    .sort();

describe('parseIcsBusy (лента Google)', () => {
  const all = parseIcsBusy(
    FEED,
    d('2026-12-01T00:00:00Z'),
    d('2026-12-31T00:00:00Z'),
  );

  it('повтор: EXDATE убран, перенесённый инстанс на новом месте, отменённый выпал', () => {
    expect(iso(all)).toEqual([
      '2026-12-01T07:00:00.000Z..2026-12-01T08:00:00.000Z',
      '2026-12-03T12:00:00.000Z..2026-12-03T13:00:00.000Z',
      '2026-12-05T07:00:00.000Z..2026-12-05T08:00:00.000Z',
      '2026-12-06T07:00:00.000Z..2026-12-06T08:00:00.000Z',
      '2026-12-10T15:00:00.000Z..2026-12-10T16:30:00.000Z',
      '2026-12-12T09:00:00.000Z..2026-12-12T10:00:00.000Z',
      '2026-12-20T00:00:00.000Z..2026-12-21T00:00:00.000Z',
    ]);
    expect(all.skipped).toBe(0);
  });

  it('TRANSPARENT на весь день и CANCELLED время не занимают', () => {
    const days = all.intervals.map((i) => i.start.toISOString().slice(0, 10));
    expect(days).not.toContain('2026-12-07');
    expect(days).not.toContain('2026-12-11');
  });

  it('весь день с TRANSP:OPAQUE занимает сутки (полночь UTC, как в CalDAV)', () => {
    expect(iso(all)).toContain(
      '2026-12-20T00:00:00.000Z..2026-12-21T00:00:00.000Z',
    );
  });

  it('повторения разворачиваются только в окне запроса', () => {
    const r = parseIcsBusy(
      FEED,
      d('2026-12-05T00:00:00Z'),
      d('2026-12-06T00:00:00Z'),
    );
    expect(iso(r)).toEqual([
      '2026-12-05T07:00:00.000Z..2026-12-05T08:00:00.000Z',
    ]);
  });

  it('перенесённый инстанс виден в окне нового времени, хотя исходное — вне', () => {
    const r = parseIcsBusy(
      FEED,
      d('2026-12-03T11:00:00Z'),
      d('2026-12-03T14:00:00Z'),
    );
    expect(r.intervals).toHaveLength(1);
    expect(r.intervals[0].summary).toBe('Утренняя планёрка (перенос)');
  });

  it('событие, заходящее в окно сбоку, пересекает его', () => {
    const r = parseIcsBusy(
      FEED,
      d('2026-12-10T16:00:00Z'),
      d('2026-12-10T17:00:00Z'),
    );
    expect(r.intervals.map((i) => i.summary)).toEqual(['Супервизия']);
  });

  it('осиротевший RECURRENCE-ID без мастера — обычное событие', () => {
    const orphan = FEED.replace(
      /UID:rec-series-1@google.com/g,
      'UID:x@g',
    ).replace(
      /BEGIN:VEVENT\r?\nDTSTART;TZID=Europe\/Moscow:20261201T100000[\s\S]*?END:VEVENT\r?\n/,
      '',
    );
    const r = parseIcsBusy(
      orphan,
      d('2026-12-01T00:00:00Z'),
      d('2026-12-04T00:00:00Z'),
    );
    expect(iso(r)).toEqual([
      '2026-12-03T12:00:00.000Z..2026-12-03T13:00:00.000Z',
    ]);
  });

  it('событие без DTEND со временем — час, мусорный DTSTART не роняет ленту', () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'UID:a',
      'DTSTART:20261215T100000Z',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:b',
      'DTSTART:не-дата',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const r = parseIcsBusy(
      ics,
      d('2026-12-01T00:00:00Z'),
      d('2026-12-31T00:00:00Z'),
    );
    expect(iso(r)).toEqual([
      '2026-12-15T10:00:00.000Z..2026-12-15T11:00:00.000Z',
    ]);
  });

  it('бесконечное правило, начатое давно, не виснет', () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'UID:a',
      'DTSTART:20200101T100000Z',
      'DTEND:20200101T110000Z',
      'RRULE:FREQ=DAILY',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const r = parseIcsBusy(
      ics,
      d('2026-12-01T00:00:00Z'),
      d('2026-12-03T00:00:00Z'),
    );
    expect(r.intervals).toHaveLength(2);
  });
});
