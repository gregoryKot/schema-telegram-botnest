// Живые образцы элементов — настоящие классы и компоненты. Только те, чей CSS есть в общих стилях.
import { useState, type ReactNode } from 'react';
import { PaperAlert } from '../../../components/paper/PaperAlert';
import { Disclosure, DS_FOLD } from '../../../../../shared/src/components/Disclosure';
import { LineTabs } from '../../../components/LineTabs';
import { SkeletonLines } from '../../../components/Skeleton';

function Tabs({ look }: { look: 'scroll' | 'quiet' }) {
  const [value, setValue] = useState<'a' | 'b'>('a');
  return (
    <LineTabs look={look} value={value} onPick={setValue} label="Образец вкладок"
      tabs={[{ id: 'a', label: 'Дневник' }, { id: 'b', label: 'Тесты', count: 2 }]} />
  );
}

function Switch() {
  const [on, setOn] = useState(true);
  return (
    <button type="button" role="switch" aria-checked={on} aria-label="Образец галочки" className="ds-switch" onClick={() => setOn(!on)}>
      <span className="ds-switch-knob" />
    </button>
  );
}

const button = (mod: string, text: string) => <button type="button" className={`ds-btn${mod}`}>{text}</button>;
const rows = (flush: string) => (
  <div className="ds-rows stb-wide">
    <div className={`ds-list-row${flush}`}>Дневник схем</div>
    <div className={`ds-list-row${flush}`}>Дневник режимов</div>
  </div>
);

export const SAMPLES: Record<string, ReactNode> = {
  'btn-primary': button('', 'Сохранить'),
  'btn-secondary': button(' ds-btn--secondary', 'Отмена'),
  'btn-quiet': button(' ds-btn--quiet', 'Позже'),
  'btn-dark': button(' ds-btn--dark', '+ Заметка'),
  'btn-lg': button(' ds-btn--lg stb-wide', 'Дальше'),
  'btn-icon': <button type="button" className="ds-btn ds-btn--icon" aria-label="Ещё">⋯</button>,
  link: <button type="button" className="ds-link">Изменить</button>,
  field: <input className="ds-input stb-wide" aria-label="Образец поля" placeholder="Название" />,
  checkbox: <Switch />,
  tabs: <Tabs look="scroll" />,
  subtabs: <Tabs look="quiet" />,
  tile: <div className="ds-card ds-card--tile stb-wide">Карта режимов</div>,
  row: rows(''),
  fold: <Disclosure title="Зачем это" classes={DS_FOLD} className="stb-wide">Через несколько дней виден повтор.</Disclosure>,
  alert: <PaperAlert role="status" title="Не получилось загрузить" text="Записи на месте." onRetry={() => undefined} />,
  chip: <><button type="button" className="ds-chip ds-chip--toggle">Тревога</button><button type="button" className="ds-chip ds-chip--toggle is-on" aria-pressed="true">Стыд</button></>,
  count: <span>Записи <span className="ds-count">12</span></span>,
  skeleton: <div className="stb-wide"><SkeletonLines widths={['80%', '60%']} /></div>,
};
