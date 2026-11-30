import type { ReactNode } from 'react';
import type { SheetLook } from '../../../../../shared/src/theme/entityLook';
import { SignArt } from '../../art/SignArt';
import { Cited } from './GuideText';

/** Строка-переход на другой лист справочника: название и строка под ним. */
export interface GuideLink { id: string; name: string; sub?: string }

/**
 * Переходы листа справочника строками списка, как в самом «Справочнике»: знак листа слева (`look`; без знака — без
 * картинки), название, строка под ним и шеврон. Тап открывает лист поверх (связанные листы, режимы и заметки фазы).
 */
export function GuideLinkRows({ items, onOpen, look, marked, extra }: {
  items: GuideLink[]; onOpen: (id: string) => void; look?: (id: string) => SheetLook | null;
  /** Строка с меткой «у клиента» (справочник открыт для клиента: режим или схема из его концептуализации). */
  marked?: (id: string) => boolean;
  extra?: (id: string) => ReactNode; // подпись справа у строки (счётчик плана), перед шевроном
}) {
  return (
    <div className="gd-rows">
      {items.map((item) => {
        const sign = look?.(item.id)?.sign;
        return (
          <button
            key={item.id} type="button" className="ds-list-row ds-list-row--hover ds-list-row--nav gd-row"
            onClick={(e) => { e.stopPropagation(); onOpen(item.id); }}
          >
            {sign && <span className="pp-row-art"><SignArt sign={sign} size="row" /></span>}
            <span className="ds-list-body">
              <span className="ds-list-title">{item.name}{marked?.(item.id) && <span className="gd-client-tag">у клиента</span>}</span>
              {item.sub?.trim() && <span className="ds-list-sub"><Cited text={item.sub} /></span>}
            </span>
            {extra?.(item.id) && <span className="gd-row-extra">{extra(item.id)}</span>}
            <span className="ds-chev" aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}
