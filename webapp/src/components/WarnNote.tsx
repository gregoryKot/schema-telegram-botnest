import type { ReactNode } from 'react';
import { SignArt } from './art/SignArt';

/** Предупреждение /link и /account/merge перед галочкой и кнопкой; вид — плашка nt-tile.
 *  `danger` — необратимая потеря аккаунта: знак «!», как у сбоя входа. Классы am-warn* — auth-account.css. */
export function WarnNote({ children, danger }: { children: ReactNode; danger?: boolean }) {
  return (
    <div className="nt-tile am-warn">
      {danger
        ? <span className="pa-alert-sign is-error" aria-hidden="true" />
        : <span className="am-warn-sign" aria-hidden="true"><SignArt sign="limits" size="row" /></span>}
      <div className="am-warn-text">{children}</div>
    </div>
  );
}
