// Живые образцы элементов — настоящие классы и компоненты. Только те, чей CSS есть в общих стилях.
import type { ReactNode } from 'react';
import { PaperAlert } from '../../../components/paper/PaperAlert';
import { Disclosure, DS_FOLD } from '../../../../../shared/src/components/Disclosure';
import { SkeletonLines } from '../../../components/Skeleton';
import { Switch, Tabs } from './sampleControls';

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
  'btn-lg': button(' ds-btn--lg', 'Дальше'),
  'btn-icon': <button type="button" className="ds-btn ds-btn--icon" aria-label="Ещё">⋯</button>,
  'btn-danger': <>{button(' ds-btn--danger', 'Удалить')}<button type="button" className="ds-btn ds-btn--danger" disabled>Удаляю…</button></>,
  'btn-on-accent': <div className="ds-card ds-card--accent stb-wide">{button(' ds-btn--on-accent', 'Начать')}</div>,
  link: <button type="button" className="ds-link">Изменить</button>,
  field: <input readOnly className="ds-input stb-wide" aria-label="Образец поля" placeholder="Название" />,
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
