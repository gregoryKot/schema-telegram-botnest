import { PaperAlert } from '../paper/PaperAlert';
import { useTr } from '../../utils/addressForm';
import { TrackerBarFrame } from './TrackerBarFrame';
import { QuestionSkeleton } from './QuestionSkeleton';

/** Пока оценки прошлого дня не пришли: силуэт, а при сбое — ошибка с повтором вместо пустой формы. */
export function BackfillGate({ failed, onRetry, onClose }: { failed: boolean; onRetry: () => void; onClose: () => void }) {
  const tr = useTr();
  if (!failed) return <QuestionSkeleton onClose={onClose} />;
  return (
    <>
      <TrackerBarFrame onClose={onClose}>{null}</TrackerBarFrame>
      <div className="tq-body">
        <PaperAlert title="Оценки этого дня не загрузились." onRetry={onRetry}
          text={tr('Проверь связь и нажми «Повторить».', 'Проверьте связь и нажмите «Повторить».')} />
      </div>
    </>
  );
}
