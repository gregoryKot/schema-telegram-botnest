// Рамка шага «Что случилось»: лист шалфея с лентой, со второго шага компактнее. На компьютере разворот: под листом
// «Что собрали» (CaseCollectedProvider кладёт строки), форма справа. Итог разбора — своя рамка пути (CaseResultStep).
// Запись истории — одна на поток (useHistorySheet в CaseFlowScreen).
import { createContext, useContext, type ReactNode } from 'react';
import type { QuickResultRow } from '../../../../shared/src/case/quick/caseQuick';
import { ExScreen } from '../exercises/ExScreen';
import { StepProgress } from '../StepProgress';
import { CaseSummaryAside } from './CaseSummaryAside';
import '../../styles/case-quick.css';

const Collected = createContext<QuickResultRow[]>([]);

/** Ответы, собранные к текущему шагу (collectedRows) — для листа «Что собрали» в колонке разворота. */
export function CaseCollectedProvider({ rows, children }: { rows: QuickResultRow[]; children: ReactNode }) {
  return <Collected.Provider value={rows}>{children}</Collected.Provider>;
}

interface Props {
  eyebrow: ReactNode;
  title: ReactNode;
  lede?: ReactNode;
  onBack: () => void;
  backLabel?: string;
  /** Второй и следующие шаги — лист полосой. */
  compact?: boolean;
  /** Номер шага из четырёх — полоса над формой; у развилок без номера её нет. */
  step?: number;
  /** «Самопомощь, не замена терапии» — только на входе в поток. */
  caution?: boolean;
  heroArt?: ReactNode;
  /** Разворот на компьютере; экран-развилка без формы стоит одной колонкой. */
  spread?: boolean;
  children: ReactNode;
}

export function CaseStepScreen({ spread = true, backLabel = 'Назад', children, eyebrow, title, lede, step, ...head }: Props) {
  const rows = useContext(Collected);
  const aside = rows.length > 0 ? <CaseSummaryAside rows={rows} className="cq-summary--aside" /> : undefined;
  return (
    <ExScreen {...head} eyebrow={eyebrow} title={title} lede={lede} look="case" spread={spread} backLabel={backLabel} aside={spread ? aside : undefined}>
      <div className="cq-step">{step && <StepProgress step={step} total={4} label="Шаг разбора" />}{children}</div>
    </ExScreen>
  );
}
