// Части «Обзора» карточки клиента, вынесенные из ClientOverviewTab: строки последних записей.
import { fmtDate } from '../../utils/format';
import { SignArt } from '../art/SignArt';
import { GuideTerm } from './guide/GuideTerm';
import { noteLook } from './noteLook';
import type { DiaryPreviewRow } from './clientOverviewModel';

/** Строки последних записей клиента: знак типа (noteLook: как в ленте «Записи» клиента), тип — тихой подписью
 *  перед фрагментом (у благодарности его называет заголовок), без цветной плашки-«таблетки».
 *  Камешков благодарности в превью не знаем — знак целиком (все камешки легли). */
export function OverviewEntryRows({ entries }: { entries: DiaryPreviewRow[] }) {
  return (
    <>
      {entries.map((e, i) => (
        <div key={i} className="tk-entry">
          <span className="pp-row-art" aria-hidden="true"><SignArt sign={noteLook(e.type).sign} size="row" /></span>
          <div className="tk-entry-body">
            <div className="ds-list-title">{e.term ? <GuideTerm {...e.term}>{e.title}</GuideTerm> : e.title}</div>
            <div className="tk-entry-sub">
              {e.typeLabel && <span className="tk-entry-type">{e.typeLabel}</span>}
              {e.excerpt && <span className="tk-entry-excerpt">{e.excerpt}</span>}
            </div>
          </div>
          <span className="ds-sub tk-entry-date">{fmtDate(e.date)}</span>
        </div>
      ))}
    </>
  );
}
