// Сверка (правило №4): что шлёт фронт ⊆ клиентский список ⊆ ANALYTICS_EVENTS;
// серверные имена через POST /api/event не принимаются.
import { readFileSync } from 'fs';
import { join } from 'path';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ANALYTICS_EVENTS } from './analytics.constants';
import { CLIENT_ANALYTICS_EVENTS } from './client-events.constants';
import { SERVER_EVENTS } from './server-events.constants';
import { TrackEventDto } from '../api/dto/analytics.dto';
import { collectSourceFiles } from '../security/collect-source-files';

const ROOT = join(__dirname, '..', '..');
// Анонимные события уходят через /api/public-event, а не /api/event.
const PUBLIC_ONLY = new Set([
  'game_app_arrive',
  'links_page_click',
  'login_confirm_open',
  'login_confirm_result',
  'practice_link_click',
]);

function frontNames(): Set<string> {
  const names = new Set<string>();
  const text = readFileSync(
    join(ROOT, 'shared/src/share/analytics.ts'),
    'utf8',
  );
  for (const m of text.matchAll(/export const \w+_EVENT\s*=\s*'([^']+)'/g))
    names.add(m[1]);
  for (const dir of ['webapp/src', 'shared/src']) {
    for (const f of collectSourceFiles(join(ROOT, dir), {
      extensions: ['.ts', '.tsx'],
    })) {
      const src = readFileSync(f, 'utf8');
      for (const m of src.matchAll(/(?<!Public)trackEvent\(\s*'([^']+)'/g))
        names.add(m[1]);
    }
  }
  return names;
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
      (n) =>
        !PUBLIC_ONLY.has(n) &&
        !(CLIENT_ANALYTICS_EVENTS as readonly string[]).includes(n),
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
