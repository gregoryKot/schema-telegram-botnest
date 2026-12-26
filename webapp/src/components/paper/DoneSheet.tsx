// «Лист готово» — один экран исхода на все сущности (docs/design/APP_2026-11.md, принцип 8, ENTITY_LOOK).
// Кризисная карточка — отдельным листом с зазором: бережная роза 25 рядом с глиной 28 читалась бы одним.
// Тексты передаёт экран, своих слов у примитива нет; подписи склеиваются здесь (glueIf).
import type { CSSProperties, ReactNode } from 'react';
import { ENTITY_LOOK, type EntityId, type PaperHue } from '../../../../shared/src/theme/entityLook';
import { DoneScene } from '../art/AppScenesMore';
import { glueIf } from '../../../../shared/src/utils/typo';
import { TaskOutcomeLine } from '../taskRun/TaskOutcomeLine';

export interface DoneAction {
  label: ReactNode;
  onClick: () => void;
}

export interface DoneSheetProps {
  entity: EntityId;
  /** Бумага листа, если у экрана она своя (трекер: «Готово» на шалфее); по умолчанию — сущности. */
  hue?: PaperHue;
  /** Своя сцена экрана вместо сцены «готово» сущности; без неё и без `done` у сущности — без сцены. */
  scene?: ReactNode;
  /** Дни серии вместе с сегодняшним — для сцены «лист дня в серии» (только реальные). */
  days?: number;
  label: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  primary: DoneAction;
  secondary?: DoneAction;
  /** Кризисная карточка над листом. */
  crisis?: ReactNode;
  titleAs?: 'h1' | 'h2';
  children?: ReactNode;
}

export function DoneSheet({ entity, hue, scene, days, label, title, sub, primary, secondary, crisis, titleAs: Title = 'h2', children }: DoneSheetProps) {
  const look = ENTITY_LOOK[entity];
  // Пустая обёртка сцены (align-self: stretch, отступ снизу) оставляла зазор над надписью.
  const picture = scene ?? (look.done ? <DoneScene entity={entity} days={days} /> : null);
  return (
    <section className="pa-done" data-entity={entity}>
      {crisis && <div className="pa-done-crisis">{crisis}</div>}
      <div className="pp-paper pa-done-sheet" style={{ '--h': hue ?? look.hue } as CSSProperties}>
        {picture != null && <div className="pa-done-scene" aria-hidden="true">{picture}</div>}
        <span className="ds-label pa-done-label">{glueIf(label)}</span>
        <Title className="pa-done-title">{title}</Title>
        {sub && <p className="pa-done-sub">{glueIf(sub)}</p>}
        {children}
        <TaskOutcomeLine />
        <div className="pa-done-actions">
          <button type="button" className="ds-btn ds-btn--lg pa-done-primary" onClick={primary.onClick}>{primary.label}</button>
          {secondary && <button type="button" className="ds-link pa-quiet" onClick={secondary.onClick}>{secondary.label}</button>}
        </div>
      </div>
    </section>
  );
}
