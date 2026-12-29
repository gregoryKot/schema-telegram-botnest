// Живые образцы элементов — настоящие классы и компоненты. Только те, чей CSS есть в общих стилях.
import { useState, type ReactNode } from 'react';
import { Avatar } from '../../../components/Avatar';
import { FullSheet } from '../../../components/FullSheet';
import { PageHeader } from '../../../components/PageHeader';
import { SignArt } from '../../../components/art/SignArt';
import { PaperAlert } from '../../../components/paper/PaperAlert';
import { Disclosure, DS_FOLD } from '../../../../../shared/src/components/Disclosure';
import { SkeletonLines } from '../../../components/Skeleton';
import { Switch, Tabs } from './sampleControls';

const button = (mod: string, text: string, onClick?: () => void) => <button type="button" onClick={onClick} className={`ds-btn${mod}`}>{text}</button>;
const rows = (
  <div className="ds-rows stb-wide">
    <div className="ds-list-row">Дневник схем</div>
    <div className="ds-list-row">Дневник режимов</div>
  </div>
);
const flushRows = (
  <div className="ds-card ds-card--tile stb-wide">
    {['Дневник схем', 'Дневник режимов'].map((t) => (
      <button key={t} type="button" className="ds-list-row ds-list-row--nav ds-list-row--flush ds-list-row--hover">
        <span className="ds-list-title">{t}</span><span className="ds-chev" aria-hidden="true" />
      </button>
    ))}
  </div>
);

// Лист целиком в плитку не помещается — открывается кнопкой, как в жизни.
function SheetSample() {
  const [open, setOpen] = useState(false);
  return <>
    {button(' ds-btn--secondary', 'Открыть лист', () => setOpen(true))}
    {open && <FullSheet label="Образец листа" title="Полный лист" onClose={() => setOpen(false)}><p>Поток или чтение поверх экрана.</p></FullSheet>}
  </>;
}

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
  row: rows,
  'row-flush': flushRows,
  'page-header': <div className="stb-wide"><PageHeader eyebrow="Дневники" title="Записи" actions={<button type="button" className="ds-link">Настроить</button>} main={button('', 'Записать')} /></div>,
  'full-sheet': <SheetSample />,
  avatar: <><Avatar initials="А" size="s" /><Avatar initials="А" size="m" /><Avatar initials="А" size="l" /></>,
  'sign-plate': <><span className="sign-plate sign-plate--sunk"><SignArt sign="cluster" size="nav" /></span><span className="sign-plate sign-plate--square sign-plate--sunk"><SignArt sign="cluster" size="row" /></span></>,
  fold: <Disclosure title="Зачем это" classes={DS_FOLD} className="stb-wide">Через несколько дней виден повтор.</Disclosure>,
  alert: <PaperAlert role="status" title="Не получилось загрузить" text="Записи на месте." onRetry={() => undefined} />,
  chip: <><button type="button" className="ds-chip ds-chip--toggle">Тревога</button><button type="button" className="ds-chip ds-chip--toggle is-on" aria-pressed="true">Стыд</button></>,
  count: <span>Записи <span className="ds-count">12</span></span>,
  skeleton: <div className="stb-wide"><SkeletonLines widths={['80%', '60%']} /></div>,
};
