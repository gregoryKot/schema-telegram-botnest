import type { ComponentType, ReactNode } from 'react';
import type { ArtProps } from '../art/paper';
import '../../styles/client-empty.css';

interface Props {
  art?: ComponentType<ArtProps>;
  title: string;
  text: ReactNode;
  action?: string;
  onAction?: () => void;
  disabled?: boolean;
  children?: ReactNode;
}

/** Пустой раздел карточки клиента: знак, заголовок, строка и одна кнопка (или выбор в children). */
export function ClientEmptyState({ art: Art, title, text, action, onAction, disabled, children }: Props) {
  return (
    <section className="tk-empty" aria-label={title}>
      {Art && <span className="tk-empty-art" aria-hidden="true"><Art size="empty" /></span>}
      <h2>{title}</h2>
      <p>{text}</p>
      {action && <button type="button" className="ds-btn tk-empty-btn" onClick={onAction} disabled={disabled}>{action}</button>}
      {children}
    </section>
  );
}
