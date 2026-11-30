import { test } from '/home/user/schema-telegram-botnest/e2e-browser/support/test';
import { asTherapist, OFFLINE_CLIENT } from '/home/user/schema-telegram-botnest/e2e-browser/support/therapistCabinet';

const OUT = '/tmp/claude-0/-home-user-schema-telegram-botnest/e3813ab2-27e6-528a-b723-0e16cba4b093/scratchpad/shots/out';
const VIEWPORTS = [
  { tag: '1280', width: 1280, height: 800 },
  { tag: '375', width: 375, height: 812 },
];
const SCREENS: Record<string, { path: string }> = {
  clients: { path: '/cabinet' },
  today: { path: '/cabinet/today' },
  overview: { path: '/cabinet/' + OFFLINE_CLIENT.urlCode },
  concept: { path: '/cabinet/' + OFFLINE_CLIENT.urlCode + '/concept' },
  plan: { path: '/cabinet/' + OFFLINE_CLIENT.urlCode + '/plan' },
  sessions: { path: '/cabinet/' + OFFLINE_CLIENT.urlCode + '/sessions' },
  tasks: { path: '/cabinet/' + OFFLINE_CLIENT.urlCode + '/tasks' },
  schemas: { path: '/cabinet/' + OFFLINE_CLIENT.urlCode + '/schemas' },
  notes: { path: '/cabinet/' + OFFLINE_CLIENT.urlCode + '/notes' },
};
const wanted = (process.env.SHOTS ?? 'clients').split(',').map((s) => s.trim()).filter(Boolean);

const pad = (n: number) => String(n).padStart(2, '0');
const local = (d: Date, h: number, m: number) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(h)}:${pad(m)}`;
const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };
const dateOnly = (d: Date) => local(d, 0, 0).slice(0, 10);
const hist = (vals: (number | null)[]) => vals.concat(Array(14).fill(null)).slice(0, 14);

const base = {
  clientAlias: null, memo: null, therapyStartDate: '2026-09-01',
  relationCreatedAt: '2026-08-15T09:00:00.000Z', meetingDays: [] as number[],
};
const CLIENTS = [
  { ...base, telegramId: 101, urlCode: 'abcdefgh', name: 'Анна', streak: 12, lastActiveDate: dateOnly(new Date()),
    daysSinceActive: 0, todayIndex: 7, recentIndexHistory: hist([7, 6, 6, 5, 7, 8, 6, 5, 4, 6, 7, 7, 6, 5]),
    nextSession: local(new Date(), 18, 30), schemaIds: ['abandonment', 'mistrust'], memo: 'Тревога перед сменой работы' },
  { ...base, telegramId: 102, urlCode: 'jkmnpqrs', name: 'Дмитрий', streak: 0, lastActiveDate: dateOnly(daysAgo(9)),
    daysSinceActive: 9, todayIndex: null, recentIndexHistory: hist([null, null, null, null, null, null, null, null, null, 3, 4, 3, 5, 4]),
    nextSession: local(daysAgo(-3), 11, 0), schemaIds: ['self_sacrifice'] },
  { ...base, telegramId: 103, urlCode: 'tuvwxyzb', name: 'Ольга', streak: 4, lastActiveDate: dateOnly(daysAgo(1)),
    daysSinceActive: 1, todayIndex: null, recentIndexHistory: hist([null, 6, 5, 7, 6, null, 5, 6, 7, 8, 7, 6, 5, 6]),
    nextSession: local(new Date(), 10, 0), schemaIds: ['mistrust', 'abandonment'] },
  { ...OFFLINE_CLIENT, name: 'Елена', recentIndexHistory: Array(14).fill(null), nextSession: null },
];

for (const name of wanted) {
  const screen = SCREENS[name];
  if (!screen) throw new Error('unknown screen ' + name);
  for (const vp of VIEWPORTS) {
    test(`shot ${name} ${vp.tag}`, async ({ browser, api }) => {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2, isMobile: vp.width < 600, hasTouch: vp.width < 600,
      });
      // api-фикстура привязана к странице по умолчанию; свою страницу подключаем заново.
      const { stubApi } = await import('/home/user/schema-telegram-botnest/e2e-browser/support/stubApi');
      const page = await context.newPage();
      const handle = await stubApi(page, { session: 'client' });
      await asTherapist(page, handle);
      handle.overrides.set('GET /api/therapy/clients', CLIENTS);
      await page.goto(screen.path);
      await page.waitForLoadState('networkidle');
      await page.waitForFunction(() => !document.querySelector('[aria-busy="true"], .skeleton, [class*="skeleton"]'), null, { timeout: 15_000 }).catch(() => {});
      await page.waitForTimeout(800);
      // фиксированная нижняя панель: растягиваем окно на всю страницу, чтобы она встала в конец
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.setViewportSize({ width: page.viewportSize()!.width, height: Math.max(h, page.viewportSize()!.height) });
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${OUT}/${name}-${vp.tag}.png`, fullPage: true });
      await context.close();
      void api;
    });
  }
}
