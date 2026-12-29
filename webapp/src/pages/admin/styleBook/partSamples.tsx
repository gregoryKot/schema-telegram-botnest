// Образцы составных элементов (ds-parts.css, FullSheet) — продолжение samples.tsx.
import { useState, type ReactNode } from 'react';
import { Avatar } from '../../../components/Avatar';
import { FullSheet } from '../../../components/FullSheet';
import { PageHeader } from '../../../components/PageHeader';
import { SignArt } from '../../../components/art/SignArt';

// Лист целиком в плитку не помещается — открывается кнопкой, как в жизни.
function SheetSample() {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className="ds-btn ds-btn--secondary" onClick={() => setOpen(true)}>Открыть лист</button>
    {open && <FullSheet label="Образец листа" title="Полный лист" onClose={() => setOpen(false)}><p>Поток или чтение поверх экрана.</p></FullSheet>}
  </>;
}

const flushRows = (
  <div className="ds-card ds-card--tile stb-wide">
    {['Дневник схем', 'Дневник режимов'].map((t) => (
      <button key={t} type="button" className="ds-list-row ds-list-row--nav ds-list-row--flush ds-list-row--hover">
        <span className="ds-list-title">{t}</span><span className="ds-chev" aria-hidden="true" />
      </button>
    ))}
  </div>
);

export const PART_SAMPLES: Record<string, ReactNode> = {
  'row-flush': flushRows,
  'page-header': <div className="stb-wide"><PageHeader eyebrow="Дневники" title="Записи" actions={<button type="button" className="ds-link">Настроить</button>} main={<button type="button" className="ds-btn">Записать</button>} /></div>,
  'full-sheet': <SheetSample />,
  avatar: <><Avatar initials="А" size="s" /><Avatar initials="А" size="m" /><Avatar initials="А" size="l" /></>,
  'sign-plate': <><span className="sign-plate sign-plate--sunk"><SignArt sign="cluster" size="nav" /></span><span className="sign-plate sign-plate--square sign-plate--sunk"><SignArt sign="cluster" size="row" /></span></>,
};
