import type { Ref } from 'react';

interface Props {
  criteria: readonly string[];
  checked: readonly number[];
  mistakes: readonly string[];
  busy: boolean;
  onToggle: (n: number) => void;
  /** Переход дальше, завершение или старт фазы; null — действия нет. */
  step: { label: string; run: () => void; primary: boolean } | null;
  anchor?: Ref<HTMLElement>;
}

/** «Когда переходить»: критерии галочками, переход (главной кнопкой, когда всё отмечено), частые ошибки. */
export function PhaseCriteria({ criteria, checked, mistakes, busy, onToggle, step, anchor }: Props) {
  if (criteria.length === 0 && mistakes.length === 0 && !step) return null;
  const count = criteria.filter((_, n) => checked.includes(n)).length;
  const full = criteria.length > 0 && count === criteria.length;
  const button = step && (full || step.primary);
  return (
    <section className="ps-col" ref={anchor} aria-label="Когда переходить">
      {criteria.length > 0 && (
        <>
          <h3 className="ps-h">Когда переходить <small>{count} из {criteria.length}</small></h3>
          <div role="group" aria-label="Критерии перехода" className="ps-rows">
            {criteria.map((text, n) => (
              <label key={text} className={`ps-row ps-crit${checked.includes(n) ? ' is-done' : ''}`}>
                <span className="ps-check"><input type="checkbox" className="tk-box" checked={checked.includes(n)} disabled={busy} onChange={() => onToggle(n)} /></span>
                <span className="ps-row-main ps-text">{text}</span>
              </label>
            ))}
          </div>
        </>
      )}
      {full && <p className="ps-ready">Всё отмечено, можно переходить</p>}
      {step && (
        <button type="button" className={button ? 'ds-btn ps-step' : 'ps-link ps-step-link'} disabled={busy} onClick={step.run}>
          {button ? step.label : `${step.label} →`}
        </button>
      )}
      {mistakes.length > 0 && (
        <details className="ps-fold">
          <summary>Частые ошибки фазы</summary>
          <ul>{mistakes.map((m) => <li key={m}>{m}</li>)}</ul>
        </details>
      )}
    </section>
  );
}
