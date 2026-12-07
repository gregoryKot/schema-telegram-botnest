import { SignArt } from '../art/SignArt';
import { hueStyle } from '../../lib/tone';
import '../../styles/auth-account.css'; // su-*

/** Заголовок окна кода 2FA: знак границы `Limits` без подложки, небо (2FA — 240, docs/archive/APP_2026-11.md, b27) — окно
 *  про доступ, а не про сбой; заголовок — тот же ds-h2 диалога. */
export function StepUpTitle({ title }: { title: string }) {
  return (
    <div className="su-head">
      <span className="pp-block-sign su-sign" style={hueStyle(240)} aria-hidden="true"><SignArt sign="limits" size="row" /></span>
      <h2 className="ds-h2 sk-dialog-title">{title}</h2>
    </div>
  );
}
