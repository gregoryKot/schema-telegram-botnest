import { test } from '/home/user/schema-telegram-botnest/.claude/worktrees/agent-a752a9439b4491322/e2e-browser/support/test';
import { asTherapist, OFFLINE_CLIENT } from '/home/user/schema-telegram-botnest/.claude/worktrees/agent-a752a9439b4491322/e2e-browser/support/therapistCabinet';

const OUT = '/tmp/claude-0/-home-user-schema-telegram-botnest/fa6c024e-d832-5828-b0b6-ad6ad45f618c/scratchpad/p5';
const VIEWPORTS = [
  { tag: '1280', width: 1280, height: 1500 },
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
  'session-work': { path: '/cabinet/' + OFFLINE_CLIENT.urlCode + '/sessions' },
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
      const { stubApi } = await import('/home/user/schema-telegram-botnest/.claude/worktrees/agent-a752a9439b4491322/e2e-browser/support/stubApi');
      const page = await context.newPage();
      const handle = await stubApi(page, { session: 'client' });
      await asTherapist(page, handle);
      handle.overrides.set('GET /api/therapy/clients', CLIENTS);
      const cid = -57;
      const nowIso = new Date().toISOString();
      const pItem = (id: number, text: string, status: string, phaseId: number | null, extra: object = {}) => ({
        id, clientId: String(cid), rubric: 'custom', text, status, position: id, sourceAddress: null, source: null,
        taskId: null, phaseId, createdAt: nowIso, updatedAt: nowIso, ...extra });
      const ph = (id: number, position: number, name: string, tpl: string, weeks: number, startedAt: string | null, endedAt: string | null) =>
        ({ id, position, name, goal: null, weeks, templatePhaseId: tpl, startedAt, endedAt, criteriaDone: [], note: null });
      handle.overrides.set(`GET /api/therapy/path/${cid}`, { path: { id: 1, clientId: String(cid), startDate: '2026-09-01', templateId: 'general', createdAt: nowIso, updatedAt: nowIso, phases: [
        ph(1, 0, 'Оценка и концептуализация', 'assessment', 4, '2026-09-01', '2026-09-28'),
        ph(2, 1, 'Режимы и осознавание', 'bonding', 8, '2026-09-28', null),
        ph(3, 2, 'Работа с Критиком', 'change', 8, null, null)] } });
      handle.overrides.set(`GET /api/therapy/plan/${cid}`, [
        pItem(1, 'Собрать историю и запрос', 'done', 1),
        pItem(2, 'Стул Уязвимого Ребёнка: назвать потребность', 'active', 2, { rubric: 'between' }),
        pItem(3, 'Разобрать убеждение «меня бросят»', 'planned', 2, { rubric: 'between' }),
        pItem(4, 'Дневник режимов три раза в неделю', 'active', 2, { taskId: 5 }),
        pItem(5, 'Письмо Критику', 'planned', 3), pItem(6, 'Диалог режимов на стульях', 'planned', 3),
      ]);
      handle.overrides.set(`GET /api/therapy/notes/${cid}/plan-work`, { entries: [
        { noteId: 11, date: '2026-11-27', planItemIds: [2, 4] }, { noteId: 10, date: '2026-11-13', planItemIds: [2] }, { noteId: 9, date: '2026-09-02', planItemIds: [1] } ] });
      const note = (id: number, date: string, text: string, planItemIds: number[]) => ({ id, therapistId: 1, clientId: String(cid), date, text, planItemIds, work: [], createdAt: nowIso });
      handle.overrides.set(`GET /api/therapy/notes/${cid}`, { total: 3, notes: [
        note(11, '2026-11-27', 'Работали со Стулом Уязвимого Ребёнка, назвали потребность в заботе.', [2, 4]),
        note(10, '2026-11-13', 'Разобрали дневник режимов, договорились о задании.', [2]),
        note(9, '2026-09-02', 'Знакомство, правила связи.', [1]) ] });
      const d = (n: number) => dateOnly(daysAgo(n));
      const task = (tid: number, text: string, extra: object = {}) => ({ id: tid, userId: String(cid), assignedBy: '2', type: 'custom', text, targetDays: null, needId: null,
        dueDate: d(-5), done: null, completedAt: null, createdAt: nowIso, ...extra });
      handle.overrides.set(`GET /api/therapy/tasks/client/${cid}`, [
        task(1, 'Дневник режимов: три записи за неделю', { dueDate: d(-4) }),
        task(2, 'Письмо Критику, без отправки', { dueDate: d(3) }),
        task(3, 'Практика «Безопасное место» по утрам', { done: true, completedAt: nowIso, dueDate: d(-2) }),
        task(4, 'Назвать три потребности за день', { dueDate: d(-10) }) ]);
      const sc = (vals: number[]) => ['abandonment', 'mistrust', 'self_sacrifice', 'defectiveness', 'unrelenting_standards', 'emotional_deprivation', 'subjugation'].map((id, i) => ({ id, avg: vals[i], pct5plus: Math.round(vals[i] * 11), active: vals[i] >= 4 }));
      handle.overrides.set(`GET /api/therapy/client-data/${cid}`, { name: null, mySchemaIds: [], myModeIds: [], ysqCompletedAt: nowIso, ysqActiveSchemaIds: [], childhoodRatings: {}, ysqRequestPending: false,
        ysqHistory: [{ id: 2, completedAt: nowIso, scores: sc([4.6, 4.1, 3.8, 3.2, 4.2, 2.5, 3.0]) }, { id: 1, completedAt: '2026-09-10T09:00:00.000Z', scores: sc([5.1, 4.4, 3.5, 3.6, 4.0, 2.9, 3.4]) }] });
      handle.overrides.set(`GET /api/therapy/client/${cid}/diary`, [
        { type: 'schema', date: d(1), schemaIds: ['abandonment'], excerpt: 'Подруга не ответила два дня, накрыло ощущение, что меня оставили.' },
        { type: 'mode', date: d(3), modeId: 'punitive_critic', excerpt: 'Ругала себя за сорванный дедлайн, потом заметила Критика.' },
        { type: 'gratitude', date: d(4), excerpt: 'Сосед придержал дверь и спросил, как дела.' },
        { type: 'schema', date: d(6), schemaIds: ['mistrust'], excerpt: 'Перепроверила договор трижды, не поверила на слово.' },
        { type: 'gratitude', date: d(8), excerpt: 'Тёплый чай и тишина вечером.' } ]);
      await page.goto(screen.path);
      await page.waitForLoadState('networkidle');
      await page.waitForFunction(() => !document.querySelector('[aria-busy="true"], .skeleton, [class*="skeleton"]'), null, { timeout: 15_000 }).catch(() => {});
      await page.waitForTimeout(800);
      if (name === 'session-work') {
        await page.getByText('Что делали на сессии — добавить').click();
        await page.waitForTimeout(500);
        await page.locator('.sw-opt').first().dispatchEvent('click');
        await page.waitForTimeout(800);
      }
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
