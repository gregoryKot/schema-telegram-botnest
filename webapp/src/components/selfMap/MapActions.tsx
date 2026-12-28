import { NeedPersonLink } from '../path/NeedPersonLink';
import { mapSupportLine, type MapFocus } from '../../../../shared/src/map/mapFocus';
import { glue } from '../../../../shared/src/utils/typo';
import { useTr } from '../../utils/addressForm';
import { haptic } from '../../haptic';

/** Низ карты: одна главная кнопка по тому, кто вышел вперёд. Детскому режиму не отвечают — новый разбор.
 *  `onPlan` есть, пока открыт шаг 5: тогда главное — собрать свой план. */
export function MapActions({ focus, onReply, onOpenCritic, onNewCase, onPlan }: {
  focus: MapFocus;
  onReply: () => void;
  onOpenCritic: () => void;
  onNewCase: () => void;
  onPlan?: () => void;
}) {
  const tr = useTr();
  const { forward } = focus;
  const punitive = forward?.kind === 'punitive';
  const line = !onPlan || punitive ? mapSupportLine(focus, tr) : null;
  const plan = onPlan && { label: 'Собрать свой план', onTap: onPlan };
  const usual = !forward ? { label: 'Разобрать момент', onTap: onNewCase }
    : forward.kind === 'child' ? { label: 'Разобрать новый момент', onTap: onNewCase }
      : punitive ? { label: 'Поддержать себя', onTap: onOpenCritic }
        : { label: 'Ответить этой части', onTap: onReply };
  // После Критика сперва поддержка: план — ссылкой.
  const main = plan && !punitive ? plan : usual;
  // Разбор — второй вход, когда главная кнопка ведёт не в него.
  const second = main.onTap !== onNewCase;
  const links = [plan && punitive ? plan : null, second ? { label: 'Разобрать новый момент', onTap: onNewCase } : null];
  return (
    <div className="pt-end">
      {onPlan && <p className="sm-line pt-open">Открыт шаг 5</p>}
      {line && <p className="sm-line">{glue(line)}</p>}
      <button type="button" className="ds-btn ds-btn--lg pt-main" onClick={() => { haptic.tap(); main.onTap(); }}>{main.label}</button>
      {links.map((l) => l && <button key={l.label} type="button" className="ds-link pt-link" onClick={() => { haptic.tap(); l.onTap(); }}>{l.label}</button>)}
      <NeedPersonLink />
    </div>
  );
}
