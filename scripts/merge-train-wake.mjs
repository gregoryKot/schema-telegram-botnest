// Будильник очереди: события от GITHUB_TOKEN (завершение CI, перезапущенного ботом) не будят
// `workflow_run`, а workflow_dispatch — будят. Прогон merge-train-wake.yml держит поезд под
// присмотром: одобряет CI, ждёт его конца и запускает очередь — мерж делает только она.
import { fileURLToPath } from 'url';
import { client } from './merge-queue-api.mjs';
import { isTrain } from './merge-train-plan.mjs';

const CI = '.github/workflows/ci.yml';
const WAKE = 'merge-train-wake.yml';
const dispatch = (call, R, file) => call('POST', `${R}/actions/workflows/${file}/dispatches`, { ref: 'main' });

/** Прогоны CI на голове поезда; action_required одобряются независимо от того, кто их породил. */
export async function approveTrain({ call, get, R }, sha) {
  const repo = R.replace('/repos/', '');
  const { workflow_runs: runs } = await get(`${R}/actions/runs?head_sha=${sha}&event=pull_request`);
  const ci = runs.filter((r) => r.path === CI && r.head_repository?.full_name === repo);
  const todo = ci.filter((r) => r.conclusion === 'action_required');
  for (const r of todo) {
    const res = await call('POST', `${R}/actions/runs/${r.id}/approve`);
    if (!res.ok) throw new Error(`approve прогона ${r.id}: HTTP ${res.status}`);
  }
  return { ci, approved: todo.length };
}

/** CI поезда закончен: прогоны есть, все завершены и ничего не ждёт одобрения. */
export const finished = (ci) => ci.length > 0 && ci.every((r) => r.status === 'completed' && r.conclusion !== 'action_required');

/** Будильник запущен, если ещё нет живого; true — запустили сейчас. */
export async function ensureWake({ call, get, R }) {
  const live = await Promise.all(['queued', 'in_progress'].map((s) => get(`${R}/actions/workflows/${WAKE}/runs?status=${s}&per_page=1`)));
  return !live.some((x) => x.total_count > 0) && (await dispatch(call, R, WAKE)).ok;
}

/** Для очереди: поезд в пути — одобрить его CI и убедиться, что будильник стоит; ошибка очередь не роняет. */
export const stirTrain = (api) => async (sha) => {
  try {
    const { approved } = await approveTrain(api, sha);
    if (approved) console.log(`Поезд: одобрено прогонов CI — ${approved}`);
    if (await ensureWake(api)) console.log('Поезд: запущен будильник очереди');
  } catch (e) {
    console.log(`::warning::будильник поезда: ${e.message}`);
  }
};

/** Тело будильника: ждёт конца CI поезда не дольше maxMs и запускает очередь. */
export async function watch({ call, get, R }, { pollMs, maxMs }) {
  const end = Date.now() + maxMs;
  while (Date.now() < end) {
    const open = await get(`${R}/pulls?state=open&base=main&per_page=100`);
    const train = open.find(isTrain);
    if (!train) return console.log('Поезда нет — будить некого');
    const { ci, approved } = await approveTrain({ call, get, R }, train.head.sha);
    if (!approved && finished(ci)) {
      await dispatch(call, R, 'merge-queue.yml');
      return console.log(`Поезд #${train.number}: CI закончился — очередь запущена`);
    }
    await new Promise((done) => setTimeout(done, pollMs));
  }
  console.log('::warning::CI поезда не закончился за отведённое время — очередь проснётся по расписанию');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const repo = process.env.GITHUB_REPOSITORY;
  const token = process.env.GITHUB_TOKEN;
  if (!repo || !token) throw new Error('нужны GITHUB_REPOSITORY и GITHUB_TOKEN');
  const { call, get } = client(process.env.GITHUB_API_URL || 'https://api.github.com', token);
  watch({ call, get, R: `/repos/${repo}` }, { pollMs: Number(process.env.WAKE_POLL_MS ?? 30_000), maxMs: Number(process.env.WAKE_MAX_MS ?? 55 * 60_000) }).catch((e) => {
    console.error(`::error::merge-train-wake: ${e.message}`);
    process.exit(1);
  });
}
