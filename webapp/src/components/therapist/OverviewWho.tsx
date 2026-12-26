import type { ReactNode } from 'react';
import { useGuide } from '../../../../shared/src/therapy/conceptGraph/guideLoader';
import { hueStyle } from '../../lib/tone';
import { useTr } from '../../utils/addressForm';
import { SignArt } from '../art/SignArt';
import type { RecallMode } from './overviewRecallModel';
import { hasLongWord } from './overviewTextFit';

/** Запроса словами нет — названия отмеченных запросов справочника (тексты справочника грузятся только тогда). */
function ConcernRequest({ ids }: { ids: readonly string[] }) {
  const tr = useTr(); const guide = useGuide();
  const names = guide?.buildConcernGuides(tr).filter((c) => ids.includes(c.id)).map((c) => c.name) ?? [];
  return names.length > 0 ? <p className="ov-req">{names.join(' · ')}</p> : null;
}

interface Props {
  request: string;
  concernIds: readonly string[];
  modes: readonly RecallMode[];
  /** Заметка «О клиенте» на экране: без неё, запроса и режимов ряда нет. */
  memoShown: boolean;
  /** «О клиенте» — всегда в дереве: набранное не теряется ни при показе экрана, ни при первом сохранении. */
  children: ReactNode;
  onMode: () => void;
}

/** Кто это и с чем пришёл: запрос крупно, под ним «О клиенте», справа режимы знаками. */
export function OverviewWho({ request, concernIds, modes, memoShown, children, onMode }: Props) {
  const empty = !request && concernIds.length === 0 && modes.length === 0 && !memoShown;
  return (
    <div className="ov-who" hidden={empty}>
      <div className="ov-who-text">
        {request ? <p className="ov-req">{request}</p> : concernIds.length > 0 && <ConcernRequest ids={concernIds} />}
        {children}
      </div>
      {modes.length > 0 && (
        <ul className="ov-modes" aria-label="Режимы">
          {modes.map((m) => (
            <li key={m.id}>
              <button type="button" className="ov-mode" onClick={onMode}>
                <span className="pp-paper ov-mode-sign" style={hueStyle(m.hue)}><SignArt sign={m.sign} size="row" /></span>
                <span className={`ov-mode-name${hasLongWord(m.name) ? ' is-long' : ''}`}>{m.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
