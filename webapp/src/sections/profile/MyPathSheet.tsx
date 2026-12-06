import '../../styles/my-path.css';
import { useTr } from '../../utils/addressForm';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import { BottomSheetShell } from '../../components/BottomSheetShell';
import { Skeleton } from '../../components/Skeleton';
import { SignArt } from '../../components/art/SignArt';
import type { ClientPathView } from '../../../../shared/src/therapy/path/pathModel';
import { useMyPath } from './useMyPath';
import { myPathStates, myPathWeek } from './myPathModel';

function PathSteps({ path }: { path: ClientPathView }) {
  const states = myPathStates(path);
  const week = myPathWeek(path);
  return (
    <>
      {week && <p className="mp-week">{week}</p>}
      <ol className="mp-steps">
        {path.phases.map((name, i) => (
          <li key={i} className={`mp-step${i === path.current ? ' is-current' : ''}`} aria-current={i === path.current ? 'step' : undefined}>
            <span className="mp-step-num" aria-hidden="true">{i + 1}</span>
            <span className="mp-step-body">
              <span className="mp-step-name">{name}</span>
              {states[i] && <span className="ds-sub">{states[i]}</span>}
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}

// Лист «Путь терапии» из «Мой терапевт»: этапы, которые наметил терапевт, и где работа сейчас (только чтение).
// Пунктов плана, заметок и дат здесь нет — это рабочее терапевта.
export function MyPathSheet({ onClose }: { onClose: () => void }) {
  const tr = useTr();
  const goBack = useHistorySheet(onClose);
  const state = useMyPath();
  return (
    <BottomSheetShell goBack={goBack} zIndex={300} label="Путь терапии">
      <div className="mp-head">
        <SignArt sign="pattern_steps" size="row" />
        <h2 className="mp-title">Путь терапии</h2>
      </div>
      <p className="mp-lede">Этапы, которые наметил терапевт. Отметка показывает, на каком этапе работа сейчас. Сроки примерные и могут сдвигаться — это нормально.</p>
      {state.status === 'loading' && <Skeleton height={220} radius={16} />}
      {state.status === 'ready' && <PathSteps path={state.path} />}
      {state.status === 'hidden' && <p className="ds-empty">Терапевт сейчас не показывает путь. Спросить о нём можно на встрече.</p>}
      {state.status === 'error' && (
        <p className="ds-empty" role="alert">
          {tr('Не получилось загрузить путь. Проверь интернет и открой его ещё раз.', 'Не получилось загрузить путь. Проверьте интернет и откройте его ещё раз.')}
        </p>
      )}
      <button type="button" className="ds-btn ds-btn--secondary mp-close" onClick={goBack}>Закрыть</button>
    </BottomSheetShell>
  );
}
