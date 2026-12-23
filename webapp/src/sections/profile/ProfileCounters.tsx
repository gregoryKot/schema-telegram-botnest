import { counterItems } from './profileModel';

interface Props { streak: number; totalDays: number; diaryCount: number | null; ysqCount: number }

/** Счётчики «Прогресса» строкой чисел Literata в блоке «ритм дней»: без плашек, между ними — волосяная линия. */
export function ProfileCounters(props: Props) {
  return (
    <div className="cpf-progress">
      <div className="ds-label cpf-label">Прогресс</div>
      <div className="cpf-counters">
        {counterItems(props).map(([n, l], i) => (
          <div key={i} className="cpf-counter">
            <div className="ds-num cpf-counter-num">{n}</div>
            <div className="cpf-counter-label">{l}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
