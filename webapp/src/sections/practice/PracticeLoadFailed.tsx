import { LoadFailedAlert } from '../../components/paper/LoadFailedAlert';

/** Задания и связь с терапевтом не загрузились: одна плашка на оба сбоя, а не вид «терапевта нет». */
export function PracticeLoadFailed({ tasks, link, onRetry }: { tasks: boolean; link: boolean; onRetry: () => Promise<unknown> }) {
  if (!tasks && !link) return null;
  const title = !link ? 'Задания не загрузились.'
    : !tasks ? 'Не удалось проверить связь с терапевтом.'
      : 'Задания и связь с терапевтом не загрузились.';
  return <div className="cp-block"><LoadFailedAlert title={title} onRetry={onRetry} /></div>;
}
