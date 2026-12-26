import { useState } from 'react';

/** Сколько имён видно сразу; «Ещё» появляется, когда скрыть можно больше двух. */
export const NAMES_SHOWN = 8;

/** Имена-кнопки блоков «У клиентов» и «В плане у»: у популярной записи сотни клиентов закрывали бы весь лист. */
export function GuideNameButtons({ items }: { items: { key: string; name: string; onClick: () => void }[] }) {
  const [all, setAll] = useState(false);
  const shown = all || items.length <= NAMES_SHOWN + 2 ? items : items.slice(0, NAMES_SHOWN);
  return (
    <>
      {shown.map((i) => (
        <button key={i.key} type="button" className="ds-btn ds-btn--secondary gd-clients-btn" onClick={i.onClick}>{i.name}</button>
      ))}
      {shown.length < items.length && (
        <button type="button" className="ds-btn ds-btn--secondary gd-clients-btn" onClick={() => setAll(true)}>Ещё {items.length - shown.length}</button>
      )}
    </>
  );
}
