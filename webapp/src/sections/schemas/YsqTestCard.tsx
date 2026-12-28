import type { CSSProperties } from 'react';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { SignHero } from '../../components/paper/SignHero';
import { fmtDate, momentDayKey } from '../../utils/format';
import { useTr } from '../../utils/addressForm';
import { glue } from '../../../../shared/src/utils/typo';

interface Props {
  progressAnswered: number | null;
  completedAt: string | null;
  onStart: () => void;
  /** Бумага теста — если герой и первая группа «Моих схем» отстоят от глины на 40°+ (ysqEntryLook); иначе белый лист. */
  onPaper: boolean;
  /** Одна во весь ряд (пустых «Выраженных» рядом нет, topPair). */
  solo?: boolean;
}

const YSQ = ENTITY_LOOK.ysq;

/** Плитка теста YSQ (компьютер): знак теста из ENTITY_LOOK и одно действие — пройти / продолжить / результаты. */
export function YsqTestCard({ progressAnswered, completedAt, onStart, onPaper, solo }: Props) {
  const tr = useTr();
  // Незаконченный прогресс приоритетнее результата: кнопка ведёт на сохранённый вопрос (autoResume).
  const action = progressAnswered !== null
    ? `продолжить (${progressAnswered} из 116) →`
    : completedAt
      ? 'Результаты'
      : 'Начать →';
  const text = progressAnswered !== null
    ? 'Тест начат – прогресс сохранён, можно продолжить с того же места'
    : completedAt
      ? 'Тест схем: результаты'
      : tr('Определи схемы автоматически – 116 вопросов, 15–20 минут', 'Определите схемы автоматически – 116 вопросов, 15–20 минут');
  return (
    <div className="cs-test-box"><div className={`${onPaper ? 'pp-paper cs-test' : 'cs-test cs-test--white'}${solo ? ' cs-test--solo' : ''}`} style={{ '--h': YSQ.hue } as CSSProperties}>
      <div className="cs-test-body">
        <div className="ds-label cs-test-label">Тест на схемы</div>
        <p className="cs-test-text">{glue(text)}</p>
        <div className="cs-test-act">
          <button className="ds-btn ds-btn--secondary" onClick={onStart}>{action}</button>
          {progressAnswered === null && completedAt && <span className="cs-test-when">пройден {fmtDate(momentDayKey(completedAt))}</span>}
        </div>
      </div>
      <div className="cs-test-art" aria-hidden="true"><SignHero sign={YSQ.sign} /></div>
    </div></div>
  );
}
