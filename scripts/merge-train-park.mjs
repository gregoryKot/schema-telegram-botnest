// Стоянка поезда: пока он в пути, у не-пассажиров снят auto-merge и стоит метка — иначе GitHub
// мержит их мимо поезда и тот распускается «main ушёл вперёд»; нет поезда — auto-merge возвращён.
// Так же стоят, пока летит отдельный вагон (правка workflow или `no-train`). Движок — merge-train.mjs.
import { holdsMerge } from './merge-hold.mjs';
import { QUEUE_STATUS } from './merge-queue-plan.mjs';
import { carsOf, isTrain } from './merge-train-plan.mjs';

export const PARKED = 'train-wait';
/** Обязательная проверка ruleset: красная у стоянки и пассажиров — ручной мерж мимо поезда закрыт. */
export const WAIT = QUEUE_STATUS;

/** Какой статус WAIT положен открытому PR сейчас. */
export function waitState(open) {
  const train = open.find(isTrain);
  const riders = new Set(train ? carsOf(train.body).map((c) => c.number) : []);
  return open.map((p) => {
    if (holdsMerge(p)) return { p, state: 'failure', description: 'Стоп: do-not-merge или «не мержить» в описании' };
    if (riders.has(p.number)) return { p, state: 'failure', description: `Едет в поезде #${train.number}, мержит очередь` };
    // Поезд в пути — ручной мерж закрыт всем снаружи, не только стоянке: он стоит поезду круга CI.
    if (train && !isTrain(p)) return { p, state: 'failure', description: `Ждёт поезд #${train.number}, руками не мержить` };
    if (has(p, PARKED)) return { p, state: 'failure', description: 'Ждёт очередь мержа, руками не мержить' };
    return { p, state: 'success', description: 'Поезд не ждёт' };
  });
}

/** Ставит WAIT на голову; тот же статус уже стоит — не пишет (у GitHub лимит статусов на коммит). */
export async function setWait(call, R, sha, state, description) {
  const now = await call('GET', `${R}/commits/${sha}/status`);
  const cur = now.ok ? (now.data?.statuses ?? []).find((x) => x.context === WAIT) : null;
  if (cur?.state === state && cur.description === description) return true;
  const r = await call('POST', `${R}/statuses/${sha}`, { state, description, context: WAIT });
  if (!r.ok) console.log(`::warning::статус ${WAIT} на ${sha.slice(0, 7)} не поставлен: HTTP ${r.status}`);
  return r.ok;
}

const has = (p, name) => p.labels.some((l) => l.name === name);

/** Кого очередь видит без auto-merge и кому закрытые поезда его не возвращают: поезд, пассажиры и стоянка (её auto-merge вернёт unpark). */
export function keepers(open) {
  const train = open.find(isTrain);
  const parked = open.filter((p) => has(p, PARKED)).map((p) => p.number);
  return new Set(train ? [train.number, ...carsOf(train.body).map((c) => c.number), ...parked] : parked);
}

export function parking({ api, call, R }) {
  /** Поезд в пути: открытые не-пассажиры с auto-merge — на стоянку (сперва метка: без неё снятое не вернётся). */
  const park = async (open, riders) => {
    for (const p of open) {
      if (isTrain(p) || riders.has(p.number) || !p.auto_merge || p.draft) continue;
      if (!has(p, PARKED) && !(await api.label(p.number, PARKED))) continue;
      if (await api.autoMerge({ number: p.number, node: p.node_id }, false)) console.log(`#${p.number}: ждёт поезд, auto-merge снят`);
    }
  };

  /** Поезда нет: стоянка пустеет; `prs` — разобранные очередью, их пассажирский auto-merge снова свой. */
  const unpark = async (open, prs = []) => {
    for (const p of open.filter((x) => has(x, PARKED))) {
      if (!p.auto_merge && !p.draft && !holdsMerge(p)) {
        // Не вернулся — метка остаётся, следующий прогон повторит.
        if (!(await api.autoMerge({ number: p.number, node: p.node_id }, true))) continue;
        p.auto_merge = {};
        const pr = prs.find((x) => x.number === p.number);
        if (pr) pr.auto = true;
      }
      await call('DELETE', `${R}/issues/${p.number}/labels/${PARKED}`);
      p.labels = p.labels.filter((l) => l.name !== PARKED);
    }
  };

  /** Конец прогона: каждому открытому PR — статус WAIT по его месту относительно поезда. */
  const signal = async (open) => {
    for (const { p, state, description } of waitState(open)) await setWait(call, R, p.head.sha, state, description);
  };

  /** Отдельный вагон (PR с правкой workflow или `no-train`) в полёте: ему свой auto-merge, остальные — на стоянку. */
  const hold = async (open, solo) => {
    await unpark(open.filter((p) => p.number === solo.number));
    await park(open, new Set([solo.number]));
    console.log(`#${solo.number} едет отдельным вагоном (в поезд ему нельзя): остальные ждут его мержа`);
  };

  return { park, unpark, hold, signal };
}
