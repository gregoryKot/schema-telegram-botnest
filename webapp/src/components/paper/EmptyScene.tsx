import type { ComponentType, ReactNode } from 'react';
import type { ArtProps } from '../art/paper';
import { glueIf } from '../../../../shared/src/utils/typo';
import '../../styles/client-empty.css';

interface Props {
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
      {Art && <span className="tk-empty-art" aria-hidden="true"><Art size="empty" /></span>}
      <h2>{title}</h2>
      <p>{glueIf(text)}</p>
      {action && <button type="button" className={block ? 'ds-btn tk-empty-btn' : 'ds-btn ds-btn--lg tk-empty-btn'} onClick={onAction} disabled={disabled}>{action}</button>}
      {children}
    </section>
  );
}
