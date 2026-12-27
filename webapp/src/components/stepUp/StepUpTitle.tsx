import { SignArt } from '../art/SignArt';
import '../../styles/auth-account.css'; // su-*

/** Заголовок окна кода 2FA: как шапка окон входа — тот же ds-h2 диалога слева, знак границы `Limits`
 *  на лавандовой плашке справа (окно про доступ, а не про сбой). */
export function StepUpTitle({ title }: { title: string }) {
  return (
    <div className="su-head">
      <span className="su-plate" aria-hidden="true"><SignArt sign="limits" size="row" /></span>
      <h2 className="ds-h2 sk-dialog-title">{title}</h2>
    </div>
  );
}
