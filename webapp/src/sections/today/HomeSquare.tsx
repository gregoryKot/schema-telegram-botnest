import { hueStyle } from '../../lib/tone';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { SignArt } from '../../components/art/SignArt';
import { glue } from '../../../../shared/src/utils/typo';

interface Props {
  /** Сущность плитки: бумага и знак — из ENTITY_LOOK, а не на месте. */
  entity: 'case' | 'diary';
  title: string;
  text?: string; // нет — на экране с заданием терапевта
  meta: string | null; // null — грузятся: плашка-скелетон
  onClick: () => void;
  next?: boolean; // следующий шаг пути: метка и обводка
}

/** Квадрат цветной бумаги на главной «Сегодня» (референс владельца 2026-11-04): заголовок, подпись,
 *  знак сущности, внизу мета из данных и стрелка (мета — одной строкой). На компьютере — плитка
 *  вширь, знак справа (client-today.css). Не ds-card--nav: там строка «картинка — текст — шеврон». */
export function HomeSquare({ entity, title, text, meta, onClick, next }: Props) {
  const { hue, sign } = ENTITY_LOOK[entity];
  return (
    <button type="button" className={'ct-tile pp-paper pp-square' + (next ? ' ct-tile--next' : '')} style={hueStyle(hue)} onClick={onClick} data-tour={entity}>
      {next && <span className="ct-next-chip">следующий шаг</span>}
      <span className="pp-title">{title}</span>
      {text && <span className="pp-text">{glue(text)}</span>}
      <SignArt sign={sign} size="square" />
      <span className="pp-square-foot">
        {meta === null ? <span className="pp-meta pp-meta--skeleton" aria-hidden="true" /> : <span className="pp-meta">{meta}</span>}
        <span className="pp-arrow" aria-hidden="true">→</span>
      </span>
    </button>
  );
}
