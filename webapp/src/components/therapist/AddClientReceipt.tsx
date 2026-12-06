import { TherapistInviteShare } from '../../share/TherapistInviteShare';
import { CopyFailedHint } from '../../../../shared/src/components/CopyFailedHint';
import { useCopyToClipboard } from '../../../../shared/src/utils/useCopyToClipboard';
import { INVITE_CODE_HINT } from '../../../../shared/src/therapy/therapistLinkCopy';
import type { useAddClient } from './useAddClient';
import { SignArt } from '../art/SignArt';
import { BrandMark } from '../art/BrandMark';
import { hueStyle } from '../../lib/tone';
import { INVITE_SIGN, INVITES_LOOK } from './cabinetLook';
import { CLIENT_STATE_HUE } from './clientStateLook';

// Квитанция «Новый клиент»: лист соломы (приглашение, знак Talk) или «без приложения» (карточка, BrandMark).
// У приглашения главное действие одно — «Отправить клиенту»; копирование ссылки и кода — тихие ссылки.
export function AddClientReceipt({ addClient }: { addClient: ReturnType<typeof useAddClient> }) {
  const { created, copied, copyFailed, copyInvite, reset, close } = addClient;
  const code = useCopyToClipboard();
  if (!created) return null;
  const { invite } = created;
  return (
    <section className="pp-paper tc-receipt" style={hueStyle(invite ? INVITES_LOOK.hue : CLIENT_STATE_HUE.offline)}
      aria-label={invite ? 'Приглашение создано' : 'Клиент добавлен'}>
      <span className="gr-mark tc-receipt-sign" aria-hidden="true">
        {invite ? <SignArt sign={INVITE_SIGN} size="row" /> : <BrandMark size={60} simple bare />}
      </span>
      <div className="ds-eyebrow">{invite ? 'Приглашение создано' : 'Клиент добавлен'}</div>
      <h2 className="tc-receipt-name">{created.name}</h2>
      <div className="tc-receipt-body">
        {invite ? (
          <>
            <div className="tc-code-wrap">
              <span className="ds-label">Код</span>
              <code className="tc-code">{invite.code}</code>
              <span className="ds-sub tc-code-url">{invite.url}</span>
            </div>
            <TherapistInviteShare invite={invite} label="Отправить клиенту" className="ds-btn tc-receipt-send" />
            <div className="tc-receipt-links">
              <button type="button" className="ds-link" onClick={copyInvite}>{copied ? '✓ Ссылка скопирована' : 'Скопировать ссылку'}</button>
              <button type="button" className="ds-link" onClick={() => void code.copy(invite.code)}>{code.copied ? '✓ Код скопирован' : 'Скопировать код'}</button>
            </div>
            <CopyFailedHint show={copyFailed || code.failed} />
            <p className="ds-sub tc-receipt-note">Карточка появится в списке, когда клиент подключится. До этого — в блоке «Ждут подключения».</p>
            <p className="ds-sub tc-receipt-note">{INVITE_CODE_HINT}</p>
          </>
        ) : (
          <p className="ds-sub tc-receipt-note">Добавлен как офлайн-клиент — записи и концептуализация без аккаунта в приложении.</p>
        )}
        <div className="tc-receipt-foot">
          <button type="button" className="ds-link" onClick={close}>Готово</button>
          <button type="button" className="ds-link" onClick={reset}>+ Добавить ещё</button>
        </div>
      </div>
    </section>
  );
}
