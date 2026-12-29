import { NeedPersonLink } from '../path/NeedPersonLink';
import { mapSupportLine, type MapFocus } from '../../../../shared/src/map/mapFocus';
import { glue } from '../../../../shared/src/utils/typo';
import { useTr } from '../../utils/addressForm';
import { haptic } from '../../haptic';

/** Низ карты: одна главная кнопка. `onPlan` есть, пока открыт шаг 5: тогда главное — свой план, остальное ссылками.
 *  Критику не отвечают, детскую часть в работу не зовут — у обоих экран поддержки (`onSupport`). */
export function MapActions({ focus, onReply, onSupport, onNewCase, onPlan, done }: {
  focus: MapFocus;
  onReply: () => void;
  onSupport: () => void;
  onNewCase: () => void;
  onPlan?: () => void; done?: boolean;
}) {
  const tr = useTr();
  const { forward } = focus;
  const support = forward?.kind === 'punitive' || forward?.kind === 'child';
  const line = onPlan ? null : mapSupportLine(focus, tr);
  const usual = !forward ? { label: 'Разобрать момент', onTap: onNewCase }
    : support ? { label: 'Поддержать себя', onTap: onSupport }
      : { label: 'Ответить этой части', onTap: onReply };
  const main = onPlan ? { label: 'Собрать свой план', onTap: onPlan } : usual;
  // Разбор — второй вход, когда главная кнопка ведёт не в него.
  const links = [
    onPlan && support ? usual : null,
    main.onTap !== onNewCase ? { label: 'Разобрать новый момент', onTap: onNewCase } : null,
  ];
  return (
    <div className="pt-end">
      {(onPlan || done) && <p className="sm-line pt-open">{onPlan ? 'Открыт шаг 5' : 'Шаги пройдены. Мой план — на «Сегодня».'}</p>}
      {line && <p className="sm-line">{glue(line)}</p>}
      <button type="button" className="ds-btn ds-btn--lg pt-main" onClick={() => { haptic.tap(); main.onTap(); }}>{main.label}</button>
      {links.map((l) => l && <button key={l.label} type="button" className="ds-link pt-link" onClick={() => { haptic.tap(); l.onTap(); }}>{l.label}</button>)}
      <NeedPersonLink />
    </div>
  );
}
