import { PATH_STEP_NAMES, type PathStep } from '../../../../shared/src/path/pathStep';

const STATE_WORDS = { done: 'пройден', now: 'сейчас', next: 'впереди' } as const;

/** Пять шагов столбиком. Когда открыт пятый, он живёт крупным полем под списком, а не строкой. */
export function PathStops({ step, hint }: { step: PathStep; hint?: string }) {
  const current = step === 'done' ? 6 : step;
  const names = current >= 5 ? PATH_STEP_NAMES.slice(0, 4) : PATH_STEP_NAMES;
  return (
    <ol className="pt-stops">
      {names.map((name, i) => {
        const state = i + 1 < current ? 'done' : i + 1 === current ? 'now' : 'next';
        return (
          <li key={name} className={`pt-stop is-${state}`} aria-current={state === 'now' ? 'step' : undefined}>
            <span className="pt-stop-mark" aria-hidden="true">{state === 'done' ? '✓' : i + 1}</span>
            <span className="pt-stop-body">
              <span className="pt-stop-name">{name}</span>
              <span className="ds-vh">{STATE_WORDS[state]}</span>
              {state === 'now' && hint && <span className="pt-note">{hint}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
