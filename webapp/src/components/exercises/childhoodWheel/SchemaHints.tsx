import { hintSchemas } from '../../../../../shared/src/childhoodWheel/childhoodWheel';
import type { NeedId } from '../../../../../shared/src/needs/types';
import { hueStyle, NEED_HUE } from '../../../lib/tone';
import { Layers } from '../../art/PaperArt';
import { SchemaHintHead } from './SchemaHintHead';
import '../../../styles/sheet-childhood.css';

/**
 * «Схемы, которые могли сформироваться» по низким потребностям: лист бумаги потребности (NEED_HUE) — её знак,
 * домен и схемы тихими кнопками на светлой бумаге (тап открывает описание схемы); ниже — справочник.
 */
export function SchemaHints({
  lowIds,
  ratings,
  onOpenSchema,
  onOpenSchemas,
}: {
  lowIds: NeedId[];
  ratings: Record<string, number>;
  onOpenSchema: (schemaId: string) => void;
  onOpenSchemas?: () => void;
}) {
  return (
    <section className="chw-hints">
      <h2 className="ds-label">Схемы, которые могли сформироваться</h2>
      <p className="chw-hints-lede">
        Когда потребность хронически не удовлетворялась в детстве, складываются схемы: выводы о себе и других вроде «со мной что-то не так» вместе с их чувствами.
        Диагнозом схема не служит: когда-то она верно описывала детский мир, а теперь включается и там, где всё иначе.
      </p>
      {lowIds.map((id) => (
        <div key={id} className="pp-paper chw-hint" style={hueStyle(NEED_HUE[id])}>
          <SchemaHintHead id={id} score={ratings[id]} />
          <div className="chw-chips">
            {hintSchemas(id).map((s) => (
              <button key={s.id} type="button" className="ds-chip ds-chip--toggle chw-chip" onClick={() => onOpenSchema(s.id)}>
                {s.name}
              </button>
            ))}
          </div>
        </div>
      ))}
      {onOpenSchemas && (
        <button type="button" className="ds-card ds-card--row ds-card--nav ds-card--hover ds-card--tile" onClick={onOpenSchemas}>
          <span className="pp-row-art"><Layers size="row" /></span><span className="ds-list-body"><span className="ds-list-title">Подробнее о схемах</span><span className="ds-list-sub">Что они значат и как с ними работать</span></span>
          <span className="ds-chev" aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
