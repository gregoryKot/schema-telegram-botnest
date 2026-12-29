// Шапка окна со знаком: заголовок слева, знак справа на плашке 72. Одна на листы (BottomSheetShell) и окна (Dialog).
import type { ReactNode } from 'react';
import type { SignKey } from '../../../shared/src/theme/entityLook';
import { glueIf } from '../../../shared/src/utils/typo';
import { SignArt } from './art/SignArt';
import '../styles/sheet-tasks.css'; // .sk-dialog-*

export interface WindowHeadProps {
  title: ReactNode;
  sign?: SignKey;
  /** Своя картинка вместо знака (знак продукта). */
  art?: ReactNode;
  /** Надпись над заголовком. */
  label?: ReactNode;
  /** Подпись под заголовком. */
  sub?: ReactNode;
  /** Бережный розовый тон плашки: только «Помощь рядом». */
  care?: boolean;
  /** Заголовок меняется на ходу (фазы дыхания): его читает скринридер. */
  live?: boolean;
}

export function WindowHead({ title, sign, art, label, sub, care, live }: WindowHeadProps) {
  return (
    <div className="pp-head sk-dialog-head">
      <div className="sk-dialog-head-text">
        {label && <span className="sk-dialog-note">{glueIf(label)}</span>}
        <h2 className="sk-dialog-title" aria-live={live ? 'polite' : undefined}>{glueIf(title)}</h2>
        {sub && <p className="sk-dialog-note">{glueIf(sub)}</p>}
      </div>
      <span className={care ? 'sign-plate sign-plate--window is-care' : 'sign-plate sign-plate--window'} aria-hidden="true">
        {art ?? (sign && <SignArt sign={sign} size="row" plate="none" />)}
      </span>
    </div>
  );
}
