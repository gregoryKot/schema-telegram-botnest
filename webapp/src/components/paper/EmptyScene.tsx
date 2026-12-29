import type { ComponentType, ReactNode } from 'react';
import { ArtFrameContext, type ArtProps } from '../art/paper';
import { Pebbles, Sheets } from '../art/PaperArt';
import { SceneStage } from '../art/sceneKit';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { glueIf } from '../../../../shared/src/utils/typo';
import '../../styles/client-empty.css';

const SCALE = 220 / 120;
/** Нижняя точка мотива в холсте 120×64 — она встаёт на землю подложки (верх линии — y 208). */
const baseOf = (art: ComponentType<ArtProps>) => (art === Sheets ? 61 : art === Pebbles ? 50 : 55);

interface Props {
  /** Знак своего раздела — мотив или сцена; подложку под ним рисует сам EmptyScene. */
  art?: ComponentType<ArtProps>;
  title: string;
  text: ReactNode;
  action?: string;
  onAction?: () => void;
  disabled?: boolean;
  children?: ReactNode;
  /** Пуст один блок на странице, а не раздел: плитка, заголовок 20 и кнопка 44. */
  block?: boolean;
}

/** Пусто: картинка, заголовок, строка и одно действие (или выбор в children). */
export function EmptyScene({ art: Art, title, text, action, onAction, disabled, children, block }: Props) {
  return (
    <section className={block ? 'tk-empty tk-empty--block' : 'tk-empty'} aria-label={title}>
      {Art && (
        <span className="tk-empty-art" aria-hidden="true">
          <SceneStage hue={ENTITY_LOOK.therapist.hue}>
            <ArtFrameContext.Provider value={{ x: 46, y: 208 - baseOf(Art) * SCALE, w: 220, h: 64 * SCALE }}><Art /></ArtFrameContext.Provider>
          </SceneStage>
        </span>
      )}
      <h2>{title}</h2>
      <p>{glueIf(text)}</p>
      {action && <button type="button" className={block ? 'ds-btn tk-empty-btn' : 'ds-btn ds-btn--lg tk-empty-btn'} onClick={onAction} disabled={disabled}>{action}</button>}
      {children}
    </section>
  );
}
