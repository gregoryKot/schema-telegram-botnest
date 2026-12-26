import { HistoryConfirmDialog } from '../../../HistoryConfirmDialog';
import type { PhaseRow } from './pathView';

interface Props {
  row: PhaseRow;
  busy: boolean;
  error: string;
  run: () => Promise<boolean>;
  onCancel: () => void;
}

const TEXT = {
  advance: { title: 'Перейти к следующей фазе?', confirm: 'Перейти', busy: 'Перехожу…' },
  finish: { title: 'Завершить фазу?', confirm: 'Завершить', busy: 'Завершаю…' },
  reopen: { title: 'Вернуть фазу в работу?', confirm: 'Вернуть', busy: 'Возвращаю…' },
} as const;

/** Вопрос перед переходом с неотмеченными критериями и перед возвратом, который сотрёт начало идущей фазы. */
export function PathPhaseAsk({ row, busy, error, run, onCancel }: Props) {
  if (row.action == null || row.action === 'start') return null;
  const text = TEXT[row.action];
  return (
    <HistoryConfirmDialog
      title={text.title} confirmLabel={text.confirm} busyLabel={text.busy} danger={false}
      message={row.action === 'reopen'
        ? `Сейчас снова будет «${row.phase.name}». Дата начала следующей фазы сотрётся.`
        : <>Не отмечено:<ul className="ph-ask">{row.openCriteria.map((c) => <li key={c}>{c}</li>)}</ul></>}
      busy={busy} error={error} run={run} onCancel={onCancel}
    />
  );
}
