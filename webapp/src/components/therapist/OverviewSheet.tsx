import type { ReactNode } from 'react';
import { ENTITY_LOOK, type Look } from '../../../../shared/src/theme/entityLook';
import { hueStyle } from '../../lib/tone';
import { SignArt } from '../art/SignArt';

/** Вид листов «Обзора»: заметка сессии и задание — как везде в продукте; план работы — знак плана техник из «Пути
 *  терапии»; записи клиента — листы на бумаге дневника; приглашение — знак «тот же человек». Соседи — не ближе 40°. */
const OVERVIEW_LOOK = {
  session: ENTITY_LOOK.note,
  tasks: ENTITY_LOOK.task,
  plan: { hue: 135, sign: 'path_timeline' },
  between: { hue: ENTITY_LOOK.diary.hue, sign: 'sheets' },
  invite: { hue: 195, sign: 'join' },
} as const satisfies Record<string, Look>;

interface Props {
  kind: keyof typeof OVERVIEW_LOOK;
  title: string;
  /** Тихая строка под заголовком: дата, состояние. */
  sub?: ReactNode;
  /** Справа в шапке: число строк или действие. */
  aside?: ReactNode;
  /** Главный лист экрана — заголовок и текст крупнее. */
  main?: boolean;
  children?: ReactNode;
}

/** Лист «Обзора» — карточка «Справочника»: бумага оттенка, знак слева, serif-заголовок, тихая подпись;
 *  содержимое — под шапкой на той же бумаге. Без содержимого — одна шапка. */
export function OverviewSheet({ kind, title, sub, aside, main, children }: Props) {
  const look = OVERVIEW_LOOK[kind];
  return (
    <section className={`pp-paper ov2-sheet${main ? ' ov2-sheet--main' : ''}`} style={hueStyle(look.hue)}>
      <div className="ov2-sheet-head">
        <span className="ov2-sheet-art" aria-hidden="true"><SignArt sign={look.sign} size="row" /></span>
        <div className="ov2-sheet-titles">
          <h2 className="ov2-sheet-title">{title}</h2>
          {sub && <p className="ds-list-sub ov2-sheet-sub">{sub}</p>}
        </div>
        {aside}
      </div>
      {children && <div className="ov2-sheet-body">{children}</div>}
    </section>
  );
}
