import '../../styles/therapist-ysq.css';
import { SignArt } from '../art/SignArt';
import { BlankRow, BlankRows } from './blank/BlankRow';
import { BlankSection } from './blank/BlankSection';
import { hasGuideEntry, useGuideTermOpen } from './guide/guideTermContext';
import { YsqCard } from './YsqCard';
import { fmtDelta, splitYsqRows, type YsqRow } from './ysqRows';

// Таблица «Схемы» терапевта в языке «бланка»: выраженные — плитки (YsqCard), невыраженные — строки со знаком домена.
export function YSQTable({ rows, hasPrev }: { rows: YsqRow[]; hasPrev: boolean }) {
  const { on, off } = splitYsqRows(rows);
  const openGuide = useGuideTermOpen(); // строка целиком открывает запись справочника: ссылка в названии не нужна
  return (
    <div className="ty">
      {on.length > 0 && (
        <BlankSection title="Выражены" meta={on.length}>
          <div className="ty-cards">{on.map((r) => <YsqCard key={r.id} r={r} hasPrev={hasPrev} />)}</div>
        </BlankSection>
      )}
      {off.length > 0 && (
        <BlankSection title="Не выражены" meta={off.length}>
          <BlankRows>
            {off.map((r) => (
              <BlankRow key={r.id} className="ty-off"
                lead={r.look && <SignArt sign={r.look.sign} size="nav" />}
                title={r.name}
                onClick={openGuide && hasGuideEntry({ kind: 'schema', id: r.id }) ? () => openGuide({ kind: 'schema', id: r.id }) : undefined}
                right={`${r.avgText} из 6${hasPrev && r.delta != null ? ` · ${fmtDelta(r.delta)}` : ''}`} />
            ))}
          </BlankRows>
        </BlankSection>
      )}
      <p className="ty-note">Выражена — как у клиента: средний балл от 4 из 6 или больше половины ответов <span className="tb-nowrap">«5–6»</span>.</p>
    </div>
  );
}
