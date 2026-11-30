/** Задачи выполняются строго по очереди; упавшая не рвёт очередь, её ошибка уходит только вызвавшему. */
export function createSerialQueue() {
  let tail: Promise<unknown> = Promise.resolve();
  return function enqueue<T>(job: () => Promise<T>): Promise<T> {
    const run = tail.then(job, job);
    tail = run.then(noop, noop);
    return run;
  };
}
const noop = () => undefined;
