import { PaperAlert } from '../../paper/PaperAlert';
import { useTr } from '../../../utils/addressForm';

type Source = { failed: boolean; reload: () => void };

/** Сбой загрузки «Плана»: одна плашка на оба запроса, «Повторить» перечитывает только упавшие. */
export function PlanLoadFailed({ path, plan }: { path: Source; plan: Source }) {
  const tr = useTr();
  if (!path.failed && !plan.failed) return null;
  const title = plan.failed
    ? tr('Не удалось загрузить план. Проверь соединение и повтори', 'Не удалось загрузить план. Проверьте соединение и повторите')
    : tr('Не удалось загрузить путь. Проверь соединение и повтори', 'Не удалось загрузить путь. Проверьте соединение и повторите');
  return (
    <PaperAlert sign="layers" title={title}
      onRetry={() => { if (path.failed) path.reload(); if (plan.failed) plan.reload(); }} />
  );
}
