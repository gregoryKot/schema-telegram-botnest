// «Что питает» листа плана: свои действия — на бумаге потребности со знаком Leaf и «Удалить», готовые — белые строки.
import { NEED_HUE, hueStyle } from '../../lib/tone';
import type { NeedId } from '../../../../shared/src/needs/types';
import type { usePlanSheetState } from '../../../../shared/src/practices/usePlanSheetState';
import { glueSpaces } from '../../../../shared/src/utils/typo';
import { useTr } from '../../utils/addressForm';
import { SignArt } from '../art/SignArt';
import { GlyphX } from '../exercises/ExScreen';
import { PaperAlert } from '../paper/PaperAlert';

interface Props {
  s: ReturnType<typeof usePlanSheetState>;
  needId: string;
}

export function PlanOptions({ s, needId }: Props) {
  const tr = useTr();
  if (s.allOptions.length === 0) return null;
  return (
    <div className="sk-field">
      <div className="ds-label">Что питает</div>
      <div className="sk-list">
        {s.allOptions.map(({ text, isUser, id }) => (
          <div key={text} className="sk-opt-row">
            <button type="button" onClick={() => s.selectText(text)}
              className={'ds-card ds-card--row ds-card--hover ds-card--tile sk-opt' + (isUser ? ' pp-paper is-mine' : '')}
              style={isUser ? hueStyle(NEED_HUE[needId as NeedId]) : undefined}>
              {isUser && <span className="pp-row-art" aria-hidden="true"><SignArt sign="leaf" size="row" /></span>}
              <span className="sk-opt-text">{glueSpaces(text)}</span>
              <span className="ds-chev" aria-hidden="true" />
            </button>
            {isUser && id !== undefined && (
              <button onClick={() => s.handleDeletePractice(id)} disabled={s.deletingIds.has(id)}
                className="sk-del" aria-label="Удалить" title="Удалить"><GlyphX /></button>
            )}
          </div>
        ))}
      </div>
      {s.deleteFailed && (
        <PaperAlert className="sk-alert" sign="leaf" title={tr('Не удалось удалить. Попробуй ещё раз.', 'Не удалось удалить. Попробуйте ещё раз.')} />
      )}
    </div>
  );
}
