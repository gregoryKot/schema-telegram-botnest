import { NeedPersonLink } from '../path/NeedPersonLink';
import { mapSupportLine, type MapFocus } from '../../../../shared/src/map/mapFocus';
import { glue } from '../../../../shared/src/utils/typo';
import { useTr } from '../../utils/addressForm';
import { haptic } from '../../haptic';

/** Низ карты: одна главная кнопка по тому, кто вышел вперёд. Детскому режиму не отвечают — новый разбор. */
export function MapActions({ focus, onReply, onOpenCritic, onNewCase }: {
  focus: MapFocus;
  onReply: () => void;
  onOpenCritic: () => void;
  onNewCase: () => void;
}) {
  const tr = useTr();
  const { forward } = focus;
  const line = mapSupportLine(focus, tr);
  const main = !forward ? { label: 'Разобрать момент', onTap: onNewCase }
    : forward.kind === 'child' ? { label: 'Разобрать новый момент', onTap: onNewCase }
      : forward.kind === 'punitive' ? { label: 'Поддержать себя', onTap: onOpenCritic }
        : { label: 'Ответить этой части', onTap: onReply };
  // Критику не отвечают, поэтому разбор остаётся вторым входом; «Ответить» сама ведёт в разбор.
  const second = forward?.kind === 'punitive';
  return (
    <div className="pt-end">
      {line && <p className="sm-line">{glue(line)}</p>}
      <button type="button" className="ds-btn ds-btn--lg pt-main" onClick={() => { haptic.tap(); main.onTap(); }}>{main.label}</button>
      {second && <button type="button" className="ds-link pt-link" onClick={() => { haptic.tap(); onNewCase(); }}>Разобрать новый момент</button>}
      <NeedPersonLink />
    </div>
  );
}
