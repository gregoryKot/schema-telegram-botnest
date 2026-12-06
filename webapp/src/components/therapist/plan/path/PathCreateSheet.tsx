import { useRef, useState } from 'react'; import { DateField } from '../../../DateField';
import { isCalendarDate } from '../../../../../../shared/src/utils/calendarDate';
import { todayStr } from '../../../../../../shared/src/utils/format';
import type { PathTemplate } from '../../../../../../shared/src/therapy/path/templates';
import { builtInOptions, emptyOption, EMPTY_ID, pickedAfterDelete, resolveChoice, type CreateChoice } from './pathCreateOptions';
import { PathTemplateRadio } from './PathTemplateRadio';
import { PathOwnTemplates } from './PathOwnTemplates';
import { useOwnTemplates } from './useOwnTemplates';
import { ConceptFullscreenSheet, type SheetBack } from '../../ConceptFullscreenSheet';

interface Props {
  templates: PathTemplate[];
  busy: boolean;
  error: string;
  /** Встроенный шаблон (null — пустой путь без фаз) или личный; true — путь собран, лист закрывается. */
  onCreate: (startDate: string, choice: CreateChoice) => Promise<boolean>;
  onClose: () => void;
}

/** Лист «Собрать путь»: шаблон (или пустой путь) и день старта; собранный путь сразу встаёт лентой. */
export function PathCreateSheet({ templates, busy, error, onCreate, onClose }: Props) {
  const back = useRef<SheetBack | null>(null);
  const [picked, setPicked] = useState(templates[0]?.id ?? EMPTY_ID);
  // день старта — местный день терапевта: он и вводит даты сам
  const [start, setStart] = useState(todayStr);
  const valid = isCalendarDate(start);
  const own = useOwnTemplates();
  const options = [...builtInOptions(templates), emptyOption];
  const save = async () => {
    if (!valid || busy) return;
    const ok = await onCreate(start, resolveChoice(picked, templates, own.list ?? []));
    if (ok) back.current?.();
  };

  return (
    <ConceptFullscreenSheet title="Собрать путь" label="Путь клиента" column={680} closeLabel="Закрыть" onClose={onClose} backRef={back} panel>
      <div className="ph-create">
        <div>
          <h2 className="pp-hero-title">Собрать путь</h2>
          <p className="ds-sub">Шаблон даёт фазы со сроками и критериями перехода из книг по схема-терапии. Названия, цели и сроки потом правятся. Клиент путь не видит.</p>
        </div>
        <fieldset className="ph-set ph-tpls">
          <legend className="ds-label">Готовые шаблоны</legend>
          {options.map((o) => <PathTemplateRadio key={o.id || 'empty'} option={o} picked={picked} onPick={setPicked} />)}
        </fieldset>
        <PathOwnTemplates own={own} picked={picked} onPick={setPicked} onDeleted={(id) => setPicked((p) => pickedAfterDelete(p, id, templates))} />
        <div className="ph-date">
          <span className="ds-label">Старт пути</span>
          <DateField label="Старт пути" value={start} onChange={setStart} />
        </div>
        {error && <div className="tb-error" role="alert">{error}</div>}
        <div>
          <button type="button" className="ds-btn" disabled={!valid || busy} aria-busy={busy || undefined} onClick={() => void save()}>Собрать</button>
        </div>
      </div>
    </ConceptFullscreenSheet>
  );
}
