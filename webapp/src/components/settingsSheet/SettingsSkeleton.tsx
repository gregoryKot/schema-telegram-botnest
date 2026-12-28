import { Skeleton } from '../Skeleton';

/** Листы силуэта по форме первых листов: «Профиль» — поле и пара вариантов, дальше строки с отметкой. */
const GROUPS: ('field' | 'pick' | number)[][] = [['field', 'pick'], [4], [1]];

const Row = ({ odd }: { odd: boolean }) => (
  <div className="ds-list-row ds-list-row--nav ds-list-row--inset">
    <div className="ds-list-body"><Skeleton width={odd ? '46%' : '58%'} height={14} /><Skeleton width="72%" height={11} /></div>
    <Skeleton width={22} height={22} radius="var(--r-4)" />
  </div>
);

/**
 * Тело листа «Настройки», пока грузятся настройки: оглавление и группы — плашки по форме
 * (листы: знак и заголовок, поле, варианты или строки через линию); заголовок-текст появляется
 * вместе с содержимым — по нему тесты листа ждут конец загрузки. Корень листа и шапку с живой
 * «← Закрыть» рисует SettingsSheet — одни и те же узлы до и после загрузки (фокус не теряется).
 * navRows — сколько пунктов будет в оглавлении (settingsNav): плашки стоят в ячейках пунктов.
 */
export function SettingsSkeleton({ navRows, lead }: { navRows: number; lead?: boolean }) {
  return (
    <div className="st-body" aria-busy="true" data-skeleton="settings">
      <div className="settings-sidenav" aria-hidden>
        {Array.from({ length: navRows }, (_, i) => (
          <div key={i} className="settings-sidenav-item st-navitem st-skel-nav"><Skeleton width="72%" height={14} /></div>
        ))}
      </div>
      <div className="st-scroll">
        <div className="settings-content-inner st-inner" aria-hidden>
          <div className="ds-h1 st-h st-skel-line"><Skeleton width={150} height={26} /></div>
          {lead && <div className="st-section st-section--lead st-skel-sheet"><Skeleton width="100%" height={150} radius="var(--r-16)" /></div>}
          {GROUPS.map((sheet, i) => (
            <div key={i} className="st-section st-skel-sheet">
              <div className="st-sec-head"><Skeleton width={44} height={24} radius="var(--r-8)" /><div className="st-skel-line"><Skeleton width={130} height={20} /></div></div>
              <div className="st-rows">
                {sheet.map((g, j) => g === 'field' ? <div key={j} className="st-row-name"><div className="st-skel-field"><Skeleton width="100%" height="100%" radius="var(--r-16)" /></div></div>
                  : g === 'pick' ? <div key={j} className="st-pick">{[0, 1].map((c) => <div key={c} className="st-pick-opt st-skel-pick"><Skeleton width={64} height={14} /></div>)}</div>
                  : Array.from({ length: g }, (_, r) => <Row key={`${j}-${r}`} odd={r % 2 === 1} />))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
