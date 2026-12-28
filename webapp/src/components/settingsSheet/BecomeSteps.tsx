import { SignArt } from '../art/SignArt';
import type { SignKey } from '../../../../shared/src/theme/entityLook';
import { stepStates } from './becomeStepsModel';

// Линия шагов заявки специалиста: кружок со знаком; текущий — кольцо акцента,
// пройденный — бейдж ✓, отказ — кольцо ошибки и «!». Статус — с сервера (api.getTherapistRequest).
const STEPS: { label: string; sign: SignKey }[] = [
  { label: 'Заявка', sign: 'chatter' },
  { label: 'Проверка', sign: 'pause' },
  { label: 'Доступ к кабинету', sign: 'talk' },
];

export function BecomeSteps({ status }: { status: string | null | undefined }) {
  const states = stepStates(status);
  return (
    <ol className="st-steps-line" aria-label="Шаги заявки">
      {STEPS.map((s, i) => (
        <li key={s.label} className={`is-${states[i]}`} aria-current={states[i] === 'now' || states[i] === 'fail' ? 'step' : undefined}>
          <span className="st-step-dot">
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
