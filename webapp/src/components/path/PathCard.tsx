import { PATH_GOAL, PATH_STEP_NAMES, type PathStep } from '../../../../shared/src/path/pathStep';
import { Skeleton } from '../Skeleton';
import '../../styles/path.css';

/** Карточка «Мой путь» на «Сегодня»; пока шаг считается — плашка той же высоты. */
export function PathCard({ step, pending, onOpen }: { step: PathStep | null; pending: boolean; onOpen: () => void }) {
  if (step === null) return pending ? <Skeleton height={124} radius={24} /> : null;
  // Шаги пройдены: спокойная строка, ведёт сразу в план.
  if (step === 'done') {
    return (
      <button type="button" className="pt-card" onClick={onOpen}>
        <span className="pt-card-eyebrow">Шаги пройдены</span>
        <span className="pt-card-name pt-card-plan">Мой план на трудный день<span aria-hidden="true">›</span></span>
      </button>
    );
  }
  return (
    <button type="button" className="pt-card" onClick={onOpen}>
      <span className="pt-card-eyebrow">{`Мой путь · шаг ${step} из 5 ›`}</span>
      <span className="pt-card-name">{PATH_STEP_NAMES[step - 1]}</span>
      <span className="pt-seg" aria-hidden="true">
        {PATH_STEP_NAMES.map((name, i) => <span key={name} className={i < step ? 'is-on' : undefined} />)}
      </span>
      <span className="pt-card-goal">{PATH_GOAL}</span>
    </button>
  );
}
