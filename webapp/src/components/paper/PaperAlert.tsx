// Сбой строкой (docs/design/APP_2026-11.md, принцип 8: пусто ≠ сбой ≠ загрузка): тихая плитка без контура
// рядом с блоком, который не загрузился или не сохранился, — бледный знак, первая фраза 15/600, вторая тише
// (обе склеиваются здесь, glueIf); у сбоя (role alert) знак один — «!», у status — бледный знак блока,, «Повторить» второстепенной (на телефоне во всю ширину). Заменяет красные
// строки, cpf-error, st-err и ds-card--warn; на нём же SaveErrorNote. Красного нет: данные на месте.
import type { ReactNode } from 'react';
import type { SignKey } from '../../../../shared/src/theme/entityLook';
import { SignArt } from '../art/SignArt';
import { glueIf } from '../../../../shared/src/utils/typo';

export interface PaperAlertProps {
  title: ReactNode;
  text?: ReactNode;
  /** Знак сущности блока — бледно, строкой; виден только у role="status". */
  sign?: SignKey;
  onRetry?: () => void;
  retryLabel?: ReactNode;
  /** Повтор идёт — кнопка неактивна. */
  retrying?: boolean;
  /** alert — сбой случился сейчас; status — спокойное напоминание: уже показанный сбой или сбой, где данные целы (удаление записи, DeleteBtn). */
  role?: 'alert' | 'status';
  className?: string;
}

export function PaperAlert({ title, text, sign, onRetry, retryLabel = 'Повторить', retrying, role = 'alert', className }: PaperAlertProps) {
  // Cup бледным на плитке не виден — вариант мотива с плашкой, в полную силу и по ширине чашки.
  const solid = sign === 'cup';
  return (
    <div className={className ? `nt-tile pa-alert ${className}` : 'nt-tile pa-alert'} role={role}>
      {role === 'alert' ? (
        <span className="pa-alert-sign is-error" aria-hidden="true" />
      ) : sign && (
        <span className={solid ? 'pa-alert-sign is-solid' : 'pa-alert-sign'} aria-hidden="true">
          <SignArt sign={sign} size="row" plate={solid ? 'surface' : undefined} />
        </span>
      )}
      <div className="pa-alert-body">
        <p className="pa-alert-title">{glueIf(title)}</p>
        {text && <p className="pa-alert-text">{glueIf(text)}</p>}
      </div>
      {onRetry && (
        <button type="button" className="ds-btn ds-btn--secondary ds-btn--sm pa-alert-retry" onClick={onRetry} disabled={retrying} aria-busy={retrying || undefined}>
          {retryLabel}
        </button>
      )}
    </div>
  );
}
