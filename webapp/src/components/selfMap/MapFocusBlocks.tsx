import type { ReactNode } from 'react';
import type { MapFocus } from '../../../../shared/src/map/mapFocus';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { glue } from '../../../../shared/src/utils/typo';
import { useTr } from '../../utils/addressForm';

const times = (n: number) => `${n} ${pluralRu(n, 'раз', 'раза', 'раз')}`;
const NOT_ALONE = 'с этим лучше не в одиночку';

/** Три блока карты. Фиолетовое поле одно: у того, кто поддерживает, а пока он молчит — у вышедшей части. */
export function MapFocusBlocks({ focus, remove }: { focus: MapFocus; remove?: ReactNode }) {
  const tr = useTr();
  const { supporter, forward, covered, hasEntries } = focus;
  const child = forward?.kind === 'child';
  return (
    <>
      {supporter ? (
        <section className="pt-field sm-block">
          <p className="sm-cap">Кто поддерживает</p>
          <h2 className="pt-field-title">Здоровый Взрослый</h2>
          <p className="sm-phrase">{supporter.phrase}</p>
          <p className="sm-cap">{supporter.count} {pluralRu(supporter.count, tr('твой ответ', 'ваш ответ'), tr('твоих ответа', 'ваших ответа'), tr('твоих ответов', 'ваших ответов'))}</p>
          {remove}
        </section>
      ) : (
        <section className="sm-block sm-block--empty">
          <p className="sm-cap">Кто поддерживает</p>
          <p>{glue(tr('Пока молчит. Здесь появятся твои слова себе.', 'Пока молчит. Здесь появятся ваши слова себе.'))}</p>
          <p>{glue(tr('Это твой спокойный взрослый голос — Здоровый Взрослый.', 'Это ваш спокойный взрослый голос — Здоровый Взрослый.'))}</p>
        </section>
      )}
      <section className={supporter || !forward ? 'sm-block sm-block--quiet' : 'pt-field sm-block'}>
        <p className="sm-cap">Кто выходит вперёд</p>
        {forward ? (
          <>
            <h2 className="pt-field-title">{forward.name}</h2>
            <p className="sm-cap">{child ? `${times(forward.count)} · ${NOT_ALONE}` : times(forward.count)}</p>
          </>
        ) : <p>{hasEntries ? 'В записях пока только здоровые части.' : 'Станет видно после первого разбора.'}</p>}
      </section>
      {(!forward || forward.kind === 'part') && (
        <section className="sm-block sm-block--quiet">
          <p className="sm-cap">Кого прикрывает</p>
          {covered ? (
            <>
              <h2 className="pt-field-title">{covered.name}</h2>
              <p className="sm-cap">{times(covered.count)} · {NOT_ALONE}</p>
            </>
          ) : <p>Станет видно позже.</p>}
        </section>
      )}
    </>
  );
}
