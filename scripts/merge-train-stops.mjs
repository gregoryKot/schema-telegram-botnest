// Остановки поезда очереди мержа: посадка PR «в полёте», прибытие закрытого
// поезда, разбор красного, отмена прогонов распущенного. Движок — merge-train.mjs.
import { DEPENDABOT } from './merge-queue-plan.mjs';
import { MAX_CARS, carsOf } from './merge-train-plan.mjs';

const RED = new Set(['failure', 'timed_out']);

/**
 * Состав с PR «в полёте» (свежие, CI идёт или только что зелёный): оставшись
 * снаружи, такой PR смержится раньше поезда и сорвёт его («main ушёл»), поэтому
 * он едет первым. `must` — кто обязан войти в ветку, иначе поезда нет. Летящий
 * не годится в поезд (бот зависимостей, `no-train`, конфликт) — поезда нет: ждём его.
 */
export function seat(picked, flying) {
  const air = flying.filter((p) => !p.train);
  const fits = air.every((p) => !p.noTrain && !p.flagged && p.author !== DEPENDABOT);
  if (picked.length < 2 || !fits || air.length >= MAX_CARS) return { cars: [], must: [] };
  return { cars: [...air, ...picked].slice(0, MAX_CARS), must: [...air, picked[0]] };
}

export function trainStops({ api, call, get, R, same }) {
  /**
   * Закрытый поезд. Смержен: пассажир с той же головой (или с влитым поверх main,
   * `same`) закрывается. Остальным
   * открытым пассажирам без auto-merge (новые коммиты, поезд закрыт руками,
   * прогон оборвался) он возвращается — раз: с auto-merge PR сюда не попадает.
   */
  const arrive = async (train, open, riding) => {
    for (const c of carsOf(train.body)) {
      const raw = open.find((p) => p.number === c.number);
      if (!raw || riding.has(c.number)) continue;
      const head = { sha: raw.head.sha, branch: raw.head.ref };
      if (train.merged_at && (head.sha === c.sha || (!raw.auto_merge && same(c, head)))) {
        await api.comment(c.number, `Смержено в составе поезда #${train.number}.`);
        if (await api.close(c.number)) await api.dropBranch(raw.head.ref);
      } else if (!raw.auto_merge && !raw.draft && !raw.labels.some((l) => l.name === 'do-not-merge') && (await api.autoMerge({ number: c.number, node: raw.node_id }, true))) {
        const why = train.merged_at ? `вошла голова ${c.sha.slice(0, 7)}, коммиты после неё не смержены` : 'PR не вошёл';
        await api.comment(c.number, `Поезд #${train.number} закрыт: ${why} — PR идёт обычным путём, auto-merge возвращён.`);
      }
    }
  };

  /** Файлы, названные в аннотациях упавших проверок поезда, и имена этих проверок. */
  const failures = async (train) => {
    const failed = train.runs.filter((r) => RED.has(r.conclusion)).slice(0, 5);
    const paths = [];
    for (const r of failed) {
      const notes = await get(`${R}/check-runs/${r.id}/annotations?per_page=50`);
      paths.push(...notes.map((a) => a.path).filter((p) => p && p !== '.github'));
    }
    return { paths, names: failed.map((r) => r.name).join(', ') };
  };

  /** Прогоны распущенного поезда отменяются: ветки уже нет, а раннеры нужны живым PR. */
  const cancelRuns = async (sha) => {
    const { workflow_runs: runs } = await get(`${R}/actions/runs?head_sha=${sha}&per_page=20`);
    for (const r of runs.filter((x) => x.status !== 'completed')) await call('POST', `${R}/actions/runs/${r.id}/cancel`);
  };

  return { arrive, failures, cancelRuns };
}
