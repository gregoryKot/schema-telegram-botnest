// Одна шапка страницы: имя раздела стоит на одной высоте на всех экранах; вид — ds-parts.css.
import type { ReactNode } from 'react';

interface Props {
  title: ReactNode;
  /** Надпись над именем. */
  eyebrow?: ReactNode;
  sub?: ReactNode;
  /** Тихие действия справа в строке надписи. */
  actions?: ReactNode;
  /** Главная кнопка: на компьютере в строке имени, на телефоне под ним во всю ширину; короткая (mainInline) — в строке везде. */
  main?: ReactNode;
  mainInline?: boolean;
  lead?: ReactNode; // аватар слева
  /** Рисунок справа — только на компьютере. */
  sign?: ReactNode;
}

export function PageHeader({ title, eyebrow, sub, actions, main, mainInline, lead, sign }: Props) {
  return (
    <header className="ds-page-head">
      {lead}
      <div className="ds-page-head-body">
        {(eyebrow || actions) && (
          <div className="ds-page-head-top">
            {eyebrow && <div className="ds-eyebrow">{eyebrow}</div>}
            {actions && <div className="ds-page-head-actions">{actions}</div>}
          </div>
        )}
        <div className={mainInline ? 'ds-page-head-row ds-page-head-row--inline' : 'ds-page-head-row'}>
          <h1 className="ds-h1">{title}</h1>
          {main}
        </div>
        {sub && <div className="ds-sub">{sub}</div>}
      </div>
      {sign && <span className="ds-page-head-sign" aria-hidden="true">{sign}</span>}
    </header>
  );
}
