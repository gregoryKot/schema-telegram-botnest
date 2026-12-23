import type { SaveOutcome } from './useSaveBadge';
import { Tick } from './ui';

/** Статус сохранения в шапке листа: слово и галочка-знак (глифа «✓» нет); гаснет только видимость (useSaveBadge). */
export function SaveBadge({ on, outcome, shot }: { on: boolean; outcome: SaveOutcome; shot: number }) {
  const err = outcome === 'err';
  return (
    <span aria-live="polite" className={`ds-badge ${err ? 'st-toast is-err' : 'ds-badge--ok st-toast'}${on ? ' is-on' : ''}`}>
      {/* Текст вставляется заново на каждый исход — живой регион его озвучивает. */}
      {shot > 0 && <span key={shot} className="st-toast-text">{!err && <Tick />}{err ? 'Не сохранилось' : 'Сохранено'}</span>}
    </span>
  );
}
