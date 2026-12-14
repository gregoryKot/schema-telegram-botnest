// Поезд очереди мержа: ≥2 отставших зелёных (на голове или по предку) PR едут одной
// веткой. Состояние — сам PR-поезд (ветка merge-train/*, автор — бот, состав в теле):
//   собран   — auto-merge пассажиров снят; бейслайны пересчитывает вторая джоба, отправляет третья;
//   в пути   — очередь ждёт только его (PR «в полёте» сели в него же, прочие ждут на стоянке -park.mjs); main ушёл —
//              в него вливается main (-restart.mjs); пассажир изменился или CI красный — пересборка без выпавших;
//   приехал  — зелёный и свежий: squash, пассажиры закрыты комментарием.
// Из merge-queue.mjs (MERGE_TRAIN=on); правила — merge-train-plan.mjs, сборка — -build.mjs, зелёный по предку — -proof.mjs,
// груз после вливания main — -cargo.mjs, посадка летящих, прибытие и разбор красного — -stops.mjs, будильник CI — -wake.mjs.
import { appendFileSync } from 'fs';
import { trainApi } from './merge-train-api.mjs';
import { buildTrain, pushTrain } from './merge-train-build.mjs';
import { cargoCheck } from './merge-train-cargo.mjs';
import { markProven } from './merge-train-proof.mjs';
import { keepers, parking } from './merge-train-park.mjs';
import { seat, trainStops } from './merge-train-stops.mjs';
import { stirTrain } from './merge-train-wake.mjs';
import { trainRestart } from './merge-train-restart.mjs';
import { planQueue } from './merge-queue-plan.mjs';
import { NO_TRAIN, TRAIN_PREFIX, blame, carsOf, isTrain, nums, pickCars, soloAhead, squashTitle, trainBody, trainTitle, trainVerdict } from './merge-train-plan.mjs';

const output = (line) => process.env.GITHUB_OUTPUT && appendFileSync(process.env.GITHUB_OUTPUT, `${line}\n`);

export function trainEngine({ call, get, R, on, dryRun, repoDir, scriptsDir, newHead }) {
  const api = trainApi({ call, R });
  const same = cargoCheck({ repoDir, scriptsDir });
  const { arrive, failures, cancelRuns } = trainStops({ api, call, get, R, same });
  const { park, unpark, hold, signal } = parking({ api, call, R });
  const stir = stirTrain({ call, get, R });
  const restart = trainRestart({ call, R, api, cancelRuns, newHead, output });

  /** Пассажир возвращается в обычную очередь: auto-merge, комментарий, виновному — метка. */
  const release = async (car, text, guilty) => {
    await api.autoMerge(car, true);
    await api.comment(car.number, text);
    if (guilty) await api.label(car.number, NO_TRAIN);
  };

  /** Собирает и открывает поезд; вошедшие пассажиры (пусто — поезда нет: не вошёл кто-то из `must`). */
  const assemble = async (picked, must = [picked[0]]) => {
    if (!repoDir) return [];
    if (dryRun) return console.log(`dry-run: собрал бы поезд из ${nums(picked)}`) ?? picked;
    const built = buildTrain({ repoDir, scriptsDir, cars: picked });
    for (const s of built.skipped) console.log(`#${s.number}: в поезд не вошёл (${s.why})`);
    if (built.reason) console.log(`::warning::поезд не собран: ${built.reason}`);
    // Первый по очереди не вошёл — идёт обычным путём; не вошёл PR «в полёте» — смержится раньше и сорвёт поезд: ждём.
    if (!built.head || must.some((c) => !built.cars.includes(c))) return [];
    const branch = TRAIN_PREFIX + Date.now().toString(36);
    const [cars, off] = [built.cars, []];
    let number = 0;
    try {
      pushTrain(repoDir, built.head, branch);
      const pr = await call('POST', `${R}/pulls`, { title: trainTitle(cars), head: branch, base: 'main', body: trainBody(cars) });
      if (!pr.ok) throw new Error(`PR-поезд не открылся: HTTP ${pr.status}`);
      number = pr.data.number;
      // Auto-merge снимается до отправления (одобрения CI), но после PR: состав уже
      // записан в его теле, и оборванный прогон не оставит пассажира без auto-merge молча.
      for (const c of cars.filter((x) => x.auto)) {
        if (!(await api.autoMerge(c, false))) throw new Error(`auto-merge #${c.number} не снят`);
        off.push(c);
      }
      output(`train_pr=${number}`);
      output(`train_ref=${branch}`);
      console.log(`Поезд #${number} собран: ${nums(cars)}`);
      for (const c of cars) await api.comment(c.number, `Едет в поезде #${number} — в ветку не пушить, main не вливать: новый коммит распускает поезд. PR закроется сам, когда поезд приедет.`);
      return cars;
    } catch (e) {
      console.log(`::warning::${String(e.stderr || e.message).trim().split('\n').pop()} — пассажиры идут обычным путём`);
      if (number) await api.close(number);
      await api.dropBranch(branch);
      for (const c of off) await api.autoMerge(c, true);
      return [];
    }
  };

  /** Открытый поезд: 'done' — прогон занят им, 'ride' — очередь ждёт только его, 'walk' — распущен, null — поезда нет. */
  const drive = async (prs, open) => {
    // Закрытые поезда доводятся здесь: смерженный без нас, закрытый руками, оборванный прогон.
    const closed = await get(`${R}/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=20`);
    const riding = new Set(open.filter(isTrain).flatMap((t) => carsOf(t.body).map((c) => c.number)));
    if (!dryRun) for (const t of closed.filter(isTrain)) await arrive(t, open, keepers(open));
    const train = prs.find((p) => p.train);
    if (!train) {
      if (dryRun) return null;
      // PR с правкой workflow или `no-train` в полёте — отдельный вагон: стоянка держится, пока он не смержится.
      const solo = planQueue(prs.filter((p) => !p.train), Date.now()).flying.find((p) => p.workflows || p.noTrain);
      return (solo ? await hold(open, solo) : await unpark(open, prs)) ?? null;
    }
    const cars = carsOf(train.body).map((c) => ({ ...c, ...prs.find((p) => p.number === c.number && (p.sha === c.sha || same(c, p))) }));
    const v = trainVerdict(train, cars, prs, Date.now(), on);
    if (v.act === 'ride' && !dryRun) await stir(train.sha);
    if (v.act === 'ride') return dryRun ? 'ride' : ((await park(open, riding)) ?? 'ride');
    if (dryRun) return console.log(`dry-run: поезд #${train.number} — ${v.act}${v.why ? ` (${v.why})` : ''}`) ?? 'done';
    // Мерж мимо поезда: тот же поезд на свежем main, а не роспуск.
    if (v.restart && (await restart(train))) return (await park(open, riding)) ?? 'done';
    const alive = cars.filter((c) => !v.gone.includes(c));
    if (v.act === 'merge') {
      const r = await call('PUT', `${R}/pulls/${train.number}/merge`, { merge_method: 'squash', commit_title: squashTitle(cars, train.number), sha: train.sha });
      if (!r.ok) return console.log(`::warning::поезд #${train.number}: мерж HTTP ${r.status} — следующий прогон повторит`) ?? 'done';
      console.log(`Поезд #${train.number} смержен: ${nums(cars)}`);
      await arrive({ number: train.number, body: train.body, merged_at: true }, open, new Set());
      for (const wf of ['ci.yml', 'merge-queue.yml']) await call('POST', `${R}/actions/workflows/${wf}/dispatches`, { ref: 'main' }); // мерж от GITHUB_TOKEN push не порождает: CI main для выкатки
      return 'done';
    }
    let [out, names] = [{ guilty: [], split: [] }, ''];
    if (v.red) {
      const f = await failures(train);
      const filesOf = Object.fromEntries(await Promise.all(alive.map(async (c) => [c.number, (await get(`${R}/pulls/${c.number}/files?per_page=100`)).map((x) => x.filename)])));
      out = blame(alive, filesOf, f.paths);
      names = f.names;
    }
    const tag = `Поезд #${train.number}`;
    await api.comment(train.number, `Поезд распущен: ${v.why}.`);
    if (await api.close(train.number)) await api.dropBranch(train.branch);
    await cancelRuns(train.sha);
    console.log(`${tag} распущен: ${v.why}`);
    for (const c of v.gone) {
      const raw = open.find((p) => p.number === c.number);
      if (raw) await release({ number: c.number, node: raw.node_id }, `${tag}: PR изменился в пути и вышел из поезда — идёт обычным путём.`);
    }
    for (const c of out.guilty) {
      await release(c, `${tag} красный (${names}), PR вышел из поезда и идёт обычным путём. Метка \`${NO_TRAIN}\` не пускает его в следующие поезда — сними её после починки.`, true);
    }
    for (const c of out.split) await release(c, `${tag} красный (${names}), виновный не найден: состав разделён, PR возвращён в обычную очередь.`);
    const rest = alive.filter((c) => !out.guilty.includes(c) && !out.split.includes(c));
    // Пересборка забирает и тех, кто сейчас «в полёте» (бывшие пассажиры — не в счёт: их данные устарели).
    const outside = prs.filter((p) => !p.train && !cars.some((c) => c.number === p.number));
    const { flying: air } = planQueue(outside, Date.now());
    // Первый зелёный в ожидании — `no-train` или workflow: поезд его не обгоняет, очередь подтянет его одного.
    const solo = soloAhead(planQueue([...rest, ...outside], Date.now()).boarders);
    if (solo) console.log(`#${solo.number} первый в очереди и едет один — поезд не пересобран`);
    const next = v.act === 'rebuild' && !solo ? seat(rest, air) : { cars: [] };
    const again = next.cars.length ? await assemble(next.cars, next.must) : [];
    for (const c of rest.filter((x) => !again.includes(x))) await release(c, `${tag} распущен (${v.why}) — PR идёт обычным путём.`);
    // Распущенные в этом прогоне в новый поезд не садятся: их данные (метки, auto-merge) уже устарели.
    return again.length ? 'done' : ((await unpark(open)) ?? 'walk');
  };

  return {
    /** PR, которые видит очередь: поезд и его пассажиры (без поезда — стоянка) — и без auto-merge. */
    riders(open) {
      const keep = keepers(open);
      return open.map((p) => (keep.has(p.number) && !p.auto_merge ? { ...p, auto_merge: {}, kept: true } : p));
    },
    drive,
    hold: (open, solo) => hold(open, solo),
    /** Статус `merge-train/wait` всем открытым PR по свежему списку (после всех записей прогона). */
    signal: async () => (dryRun ? undefined : signal(await get(`${R}/pulls?state=open&base=main&per_page=100`))),
    /** Отставших зелёных (и по предку) ≥2 — поезд вместо одиночного update-branch, с ним едут PR «в полёте»; true — прогон занят. */
    board: async (candidates, flying = []) => {
      const { cars, must } = seat(on ? pickCars(await markProven({ get, R }, candidates)) : [], flying);
      return cars.length >= 2 && (await assemble(cars, must)).length > 0;
    },
  };
}
