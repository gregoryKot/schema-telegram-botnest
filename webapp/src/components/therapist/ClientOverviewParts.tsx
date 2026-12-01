// Части «Обзора» карточки клиента (b30), вынесенные из ClientOverviewTab: «Последние записи» и пустой «Обзор».
import { fmtDate } from '../../utils/format';
import { SignArt } from '../art/SignArt';
import { noteLook } from './noteLook';
import type { DiaryPreviewRow } from './clientOverviewModel';

/** «Последние записи» — блок между линиями; у строки знак типа (noteLook: как в ленте «Записи» клиента),
 *  тип — тихой подписью перед фрагментом (у благодарности его называет заголовок), без цветной плашки-«таблетки».
 *  Камешков благодарности в превью не знаем — знак целиком (все камешки легли). */
export function OverviewEntries({ entries, onAll }: { entries: DiaryPreviewRow[]; onAll: () => void }) {
  return (
    <section className="pp-block tk-leaf">
      <div className="ds-head-row tk-card-head">
        <h2 className="ds-label tk-sec-label">Последние записи</h2>
        <button className="ds-link" onClick={onAll}>Все записи →</button>
      </div>
      {entries.map((e, i) => (
        <div key={i} className="tk-entry">
          <span className="pp-row-art" aria-hidden="true"><SignArt sign={noteLook(e.type).sign} size="row" /></span>
          <div className="tk-entry-body">
            <div className="ds-list-title">{e.title}</div>
            <div className="tk-entry-sub">
              {e.typeLabel && <span className="tk-entry-type">{e.typeLabel}</span>}
              {e.excerpt && <span className="tk-entry-excerpt">{e.excerpt}</span>}
            </div>
          </div>
          <span className="ds-sub tk-entry-date">{fmtDate(e.date)}</span>
        </div>
      ))}
    </section>
  );
}

/** Пустой «Обзор» нового клиента — строка-ссылка на вкладку концептуализации (#2047): сцена и крупная кнопка
 *  дублировали вкладку «Концептуализация» рядом. */
export function OverviewEmpty({ onOpen }: { onOpen: () => void }) {
  return (
    <section className="pp-block tk-leaf">
      <button type="button" className="ds-link tk-add-row" onClick={onOpen}>+ Заполнить концептуализацию</button>
    </section>
  );
}
