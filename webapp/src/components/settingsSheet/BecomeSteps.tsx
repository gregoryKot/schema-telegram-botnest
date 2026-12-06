import { SignArt } from '../art/SignArt';
import { hueStyle } from '../../lib/tone';
import type { SignKey } from '../../../../shared/src/theme/entityLook';

// Линия шагов заявки специалиста: кружок со знаком на бумаге своего оттенка; текущий — кольцо акцента,
// пройденный — бейдж ✓, отказ — кольцо ошибки и «!». Статус — с сервера (api.getTherapistRequest).
export type StepState = 'todo' | 'now' | 'done' | 'fail';
const STEPS: { label: string; sign: SignKey; hue: number }[] = [
  { label: 'Заявка', sign: 'chatter', hue: 70 },
  { label: 'Проверка', sign: 'pause', hue: 240 },
  { label: 'Доступ к кабинету', sign: 'talk', hue: 145 },
];

/** Состояния трёх шагов по статусу заявки (null — заявки нет). */
export function stepStates(status: string | null | undefined): StepState[] {
  if (status === 'pending') return ['done', 'now', 'todo'];
  if (status === 'approved') return ['done', 'done', 'now'];
  if (status === 'rejected') return ['fail', 'todo', 'todo'];
  return ['now', 'todo', 'todo'];
}

export function BecomeSteps({ status }: { status: string | null | undefined }) {
  const states = stepStates(status);
  return (
    <ol className="st-steps-line" aria-label="Шаги заявки">
      {STEPS.map((s, i) => (
        <li key={s.label} className={`is-${states[i]}`} aria-current={states[i] === 'now' || states[i] === 'fail' ? 'step' : undefined}>
          <span className="st-step-dot" style={hueStyle(s.hue)}>
            <SignArt sign={s.sign} size="row" />
            {states[i] === 'done' && <span className="st-step-badge" aria-label="пройден">✓</span>}
            {states[i] === 'fail' && <span className="st-step-badge" aria-label="не принята">!</span>}
          </span>
          {s.label}
        </li>
      ))}
    </ol>
  );
}
