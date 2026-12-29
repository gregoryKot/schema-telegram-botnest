import { PaperAlert } from '../../paper/PaperAlert';
import { useTr } from '../../../utils/addressForm';

type Source = { failed: boolean; reload: () => void };

/** Сбой загрузки «Плана»: одна плашка на оба запроса, «Повторить» перечитывает только упавшие. */
export function PlanLoadFailed({ path, plan }: { path: Source; plan: Source }) {
  const tr = useTr();
  if (!path.failed && !plan.failed) return null;
  return (
    <PaperAlert sign="layers" title={plan.failed ? 'План не загрузился.' : 'Путь не загрузился.'}
      text={tr('Проверь соединение и повтори', 'Проверьте соединение и повторите')}
      onRetry={() => { if (path.failed) path.reload(); if (plan.failed) plan.reload(); }} />
  );
}
