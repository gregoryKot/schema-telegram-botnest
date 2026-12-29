// Вкладка «Запись»: плитка «Расписание» (пояс, шаг, календарь) и плитка «Недельные правила».
import { useState } from 'react';
import { api } from '../../api';
import type { AvailabilityRule } from '../../api';
import { card } from './shared';
import { CalendarWeek } from './calendar/CalendarWeek';
import { ScheduleTimezonePicker } from './ScheduleTimezonePicker';
import { ScheduleSlotStepPicker } from './ScheduleSlotStepPicker';
import { pad } from '../../../../shared/src/settings/constants';

const DAYS = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const DAYS_FULL = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];

export function ScheduleSection({ rules, rulesFailed, onChange, adminKey }: {
  rules: AvailabilityRule[];
  rulesFailed: boolean;
  onChange: () => void;
  adminKey: string;
}) {
  const [day, setDay] = useState(1);
  const [start, setStart] = useState('10:00');
  const [end, setEnd] = useState('19:00');
  const [duration, setDuration] = useState(50);
  // Смена пояса или шага меняет сетку календаря — перечитываем его.
  const [tzVersion, setTzVersion] = useState(0);

  const add = async () => {
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    await api.adminCreateRule(adminKey, {
      dayOfWeek: day, startHour: sh, startMinute: sm, endHour: eh, endMinute: em,
      sessionDuration: duration,
    });
    onChange();
  };

  return (<>
    <section style={card}>
      <h2 className="adm-h">Расписание</h2>
      <p className="adm-cap u-sub u-mb16">
        Недельные правила задают базовое расписание, календарь ниже — точечные правки по дням.
      </p>
      <ScheduleTimezonePicker adminKey={adminKey} onSaved={() => { setTzVersion(v => v + 1); onChange(); }} />
      <ScheduleSlotStepPicker adminKey={adminKey} onSaved={() => setTzVersion(v => v + 1)} />
      <CalendarWeek key={tzVersion} adminKey={adminKey} />
    </section>
    <section style={card}>
      <h2 className="adm-h">Недельные правила</h2>
      {/* Сбой ≠ пусто: «правил нет» на отказе загрузки провоцирует пересоздать расписание. */}
      {rulesFailed && <p role="alert" style={{ color: 'var(--accent-red)', font: 'var(--type-caption)' }}>Не удалось загрузить расписание — возможно, неверный админ-ключ или нет соединения.</p>}
      {!rulesFailed && rules.length === 0 && <p className="u-faint14">Пока нет правил. Добавьте слоты ниже.</p>}
      {rules.map(r => (
        <div key={r.id} className={r.isActive ? 'adm-line adm-row' : 'adm-line adm-row is-off'}>
          <strong>{DAYS[r.dayOfWeek]}</strong>
          <span className="adm-cap u-flex1">
            <span className="adm-nb">{pad(r.startHour)}:{pad(r.startMinute)}–{pad(r.endHour)}:{pad(r.endMinute)}</span> · <span className="adm-nb">{r.sessionDuration} мин</span>
          </span>
          <button className="ds-btn ds-btn--secondary" onClick={() => api.adminToggleRule(adminKey, r.id, !r.isActive).then(onChange)}>
            {r.isActive ? 'Выкл' : 'Вкл'}
          </button>
          <button aria-label="Удалить правило" className="ds-btn ds-btn--icon" onClick={() => api.adminDeleteRule(adminKey, r.id).then(onChange)}>✕</button>
        </div>
      ))}
      <div className="adm-form u-mt16">
        <select aria-label="День недели" className="ds-input ds-input--sm" value={day} onChange={e => setDay(Number(e.target.value))}>
          {DAYS_FULL.map((d, i) => <option key={i} value={i}>{d}</option>)}
        </select>
        <span className="adm-pair">
          <input aria-label="Начало" className="ds-input ds-input--sm" type="time" value={start} onChange={e => setStart(e.target.value)} />–
          <input aria-label="Конец" className="ds-input ds-input--sm" type="time" value={end} onChange={e => setEnd(e.target.value)} />
        </span>
        <label className="adm-pair adm-cap">сессия, мин<input className="ds-input ds-input--sm adm-num" type="number" value={duration} onChange={e => setDuration(Number(e.target.value))} /></label>
        <button className="ds-btn ds-btn--secondary" onClick={add}>Добавить</button>
      </div>
    </section>
  </>);
}
