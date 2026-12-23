// Сверка (правило №4): что шлёт фронт ⊆ клиентский список ⊆ ANALYTICS_EVENTS;
// серверные имена через POST /api/event не принимаются.
import { join } from 'path';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ANALYTICS_EVENTS } from './analytics.constants';
import { CLIENT_ANALYTICS_EVENTS } from './client-events.constants';
import { SERVER_EVENTS } from './server-events.constants';
import { TrackEventDto } from '../api/dto/analytics.dto';
import { readFrontSources, sentEvents } from '../test-support/front-events';

const ROOT = join(__dirname, '..', '..');

// Анонимные отправки идут через /api/public-event, а не /api/event.
function frontNames(): Set<string> {
  const sent = sentEvents(readFrontSources(ROOT));
  return new Set(
    sent
      .filter((e) => !e.isPublic && !e.file.startsWith('game/'))
      .map((e) => e.name),
  );
}

const errorsFor = async (name: string) =>
  validate(plainToInstance(TrackEventDto, { name }));

describe('клиентские события POST /api/event', () => {
  it('клиентский список ⊂ ANALYTICS_EVENTS', () => {
    for (const n of CLIENT_ANALYTICS_EVENTS)
      expect(ANALYTICS_EVENTS).toContain(n);
  });

  it('каждое имя, которое шлёт фронт, есть в клиентском списке', () => {
    const missing = [...frontNames()].filter(
      (n) => !(CLIENT_ANALYTICS_EVENTS as readonly string[]).includes(n),
    );
    expect(missing).toEqual([]);
  });

  it('клиентское имя проходит DTO', async () => {
    expect(await errorsFor('share_card')).toHaveLength(0);
  });

  it.each([...SERVER_EVENTS, 'client_booking_created', 'push_subscribed'])(
    'серверное имя %s отклоняется DTO',
    async (name) => {
      expect(await errorsFor(name)).not.toHaveLength(0);
    },
  );
});
