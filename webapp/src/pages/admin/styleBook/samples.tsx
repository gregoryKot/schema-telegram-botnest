// Живые образцы элементов — настоящие классы и компоненты. Только те, чей CSS есть в общих стилях.
import type { ReactNode } from 'react';
import { PaperAlert } from '../../../components/paper/PaperAlert';
import { Disclosure, DS_FOLD } from '../../../../../shared/src/components/Disclosure';
import { WindowHead } from '../../../components/WindowHead';
import { SkeletonLines } from '../../../components/Skeleton';
import { PART_SAMPLES } from './partSamples';
import { Switch, Tabs } from './sampleControls';

const button = (mod: string, text: string) => <button type="button" className={`ds-btn${mod}`}>{text}</button>;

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
  row: <div className="ds-rows stb-wide">{['Дневник схем', 'Дневник режимов'].map((t) => <div key={t} className="ds-list-row">{t}</div>)}</div>,
  ...PART_SAMPLES,
  'window-head': <div className="stb-wide"><WindowHead sign="limits" title="Важное о самопомощи" /></div>,
  fold: <Disclosure title="Зачем это" classes={DS_FOLD} className="stb-wide">Через несколько дней виден повтор.</Disclosure>,
  alert: <PaperAlert role="status" title="Не получилось загрузить" text="Записи на месте." onRetry={() => undefined} />,
  chip: <><button type="button" className="ds-chip ds-chip--toggle">Тревога</button><button type="button" className="ds-chip ds-chip--toggle is-on" aria-pressed="true">Стыд</button></>,
  count: <span>Записи <span className="ds-count">12</span></span>,
  skeleton: <div className="stb-wide"><SkeletonLines widths={['80%', '60%']} /></div>,
};
