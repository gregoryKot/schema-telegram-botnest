import type { UserTask } from '../../api';
import { ClampText } from '../../components/ClampText';
import { Sheets } from '../../components/art/PaperArt';
import { Skeleton } from '../../components/Skeleton';
import { GlyphCheck } from '../../components/exercises/ExGlyphs';
import { hueStyle } from '../../lib/tone';
import { useTr } from '../../utils/addressForm';
import { todayStr } from '../../utils/format';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { taskRoute } from '../../../../shared/src/tasks/taskRoute';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { glueSpaces } from '../../../../shared/src/utils/typo';
import { taskTitleText } from '../practice/taskTitleText';
import { TaskSaveError } from './TaskSaveError';
import { todayTaskMeta } from './todayTask';

const PAPER = hueStyle(ENTITY_LOOK.task.hue);

interface Props {
  task: UserTask;
  more: number;
  busy: boolean;
  done: boolean;
  failed: boolean;
  onStart: (task: UserTask) => void;
  onAll: () => void;
}

/** Задание терапевта на «Сегодня»: что сделать, к какому сроку и одна кнопка. */
export function TaskCard({ task, more, busy, done, failed, onStart, onAll }: Props) {
  const tr = useTr(); const meta = todayTaskMeta(task, todayStr());
  const self = taskRoute(task).kind === 'self';
  const title = taskTitleText(task, tr); // длиннее 90: телефон — кегль меньше и целиком, компьютер — пять строк и «Читать целиком»
  return (
    <section className="tk-card pp-paper" style={PAPER} aria-label="Задание от терапевта">
      <span className="tk-label">Задание от терапевта</span>
      <Sheets />
      {title.length > 90 ? <ClampText as="h2" className="tk-title tk-title--long">{glueSpaces(title)}</ClampText> : <h2 className="tk-title">{glueSpaces(title)}</h2>}
      {meta && <p className="tk-meta">{meta}</p>}
      {failed && <TaskSaveError />}
      {done
        ? <p className="tk-done" role="status"><GlyphCheck />Задание засчитано</p>
        : (
          <button type="button" className="ds-btn ds-btn--lg tk-go" disabled={busy} aria-busy={busy} onClick={() => onStart(task)}>
            {self ? 'Готово' : 'Начать →'}
          </button>
        )}
      {more > 0 && (
        <button type="button" className="tk-all" onClick={onAll}>
          Ещё {more} {pluralRu(more, 'задание', 'задания', 'заданий')} →
        </button>
      )}
    </section>
  );
}

export function TaskCardSkeleton() {
  return (
    <div className="tk-card tk-card--loading pp-paper" style={PAPER} aria-hidden="true">
      <Skeleton width="55%" height={14} />
      <Skeleton width="85%" height={28} />
      <Skeleton width="40%" height={14} />
      <Skeleton height={48} radius={12} />
    </div>
  );
}
