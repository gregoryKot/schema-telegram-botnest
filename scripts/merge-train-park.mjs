// Стоянка поезда: пока он в пути, PR снаружи не обгоняют его нативным auto-merge.
// Сессия вливает main в свой PR сама, и GitHub мержит его, едва CI зелёный, —
// поезд распускается «main ушёл вперёд». Поэтому у не-пассажиров auto-merge снят
// и стоит метка; нет поезда — auto-merge возвращён, метка снята. Движок — merge-train.mjs.
import { carsOf, isTrain } from './merge-train-plan.mjs';

export const PARKED = 'train-wait';

const has = (p, name) => p.labels.some((l) => l.name === name);

/** Кого очередь видит без auto-merge: поезд, его пассажиры и стоянка (в пути её конфликт сводит очередь; без поезда drive вернёт auto-merge до посадки). */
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
      if (!p.auto_merge && !p.draft && !has(p, 'do-not-merge')) {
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

  return { park, unpark };
}
