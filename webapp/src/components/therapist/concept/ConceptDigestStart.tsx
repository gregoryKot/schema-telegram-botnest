import type { ClientDetail } from '../clientSheetTypes';

/** Что добавляют кнопками «Коротко»: схемы, режимы, запрос — те же пикеры, что «Изменить» в ConceptPickers. */
export type PickKind = 'schemas' | 'modes' | 'concerns';
/** Запрос открыть пикер: `n` растёт с каждым нажатием, чтобы повторный тап снова раскрыл и прокрутил. */
export interface PickRequest { kind: PickKind; n: number }

const ADD_LABEL: Record<PickKind, string> = { schemas: '+ Схемы', modes: '+ Режимы', concerns: '+ Запрос' };
const START_TEXT = 'Здесь соберётся суть случая одним взглядом. Начать проще со схем — режимы и запрос подтянутся к ним.';

export function missingPicks(d: Pick<ClientDetail, 'activeSchemaIds' | 'activeModeIds' | 'activeConcernIds'>): PickKind[] {
  const all: [PickKind, number][] = [['schemas', d.activeSchemaIds.length], ['modes', d.activeModeIds.length], ['concerns', d.activeConcernIds.length]];
  return all.filter(([, n]) => n === 0).map(([k]) => k);
}

// Низ «Коротко» в виде «Поля»: у пустой сводки — фраза «с чего начать», и кнопки того, что ещё не выбрано.
export function ConceptDigestStart({ missing, empty, onAdd }: { missing: PickKind[]; empty: boolean; onAdd: (k: PickKind) => void }) {
  if (missing.length === 0 && !empty) return null;
  return (
    <div className="tcp-dg-start">
      {empty && <p className="tcp-dg-lede">{START_TEXT}</p>}
      {missing.length > 0 && (
        <div className="tcp-dg-adds">
          {missing.map((k) => <button key={k} type="button" className="tcp-dg-add" onClick={() => onAdd(k)}>{ADD_LABEL[k]}</button>)}
        </div>
      )}
    </div>
  );
}
