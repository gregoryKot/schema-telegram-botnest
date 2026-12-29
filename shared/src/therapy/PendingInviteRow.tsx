import { useTr } from '../utils/addressForm';
import { useCopyToClipboard } from '../utils/useCopyToClipboard';
import { CopyFailedHint } from '../components/CopyFailedHint';
import { inviteCodeStyle } from './InviteCodeBox';
import type { TherapyInvite } from './therapyInvites';
import { formatMoment } from '../utils/dateText';

// Строка блока «Ждут подключения» (PendingInvitesList): кто приглашён, код,
// до какого дня он действует, копирование кода и ссылки, «Отозвать» (спрашивает окно сайта).
const muted = {
  font: 'var(--type-caption)',
  color: 'var(--text-sub)',
} as const;
const name = {
  font: 'var(--type-row)',
  color: 'var(--text)',
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 2,
  overflow: 'hidden',
  overflowWrap: 'anywhere',
} as const;
const quiet = 'ds-btn ds-btn--secondary'; // кнопки — ds-btn сайта, не своя плашка
const failedStyle = { ...muted, color: 'var(--accent-red)', marginTop: 6 };

/** Момент окончания — в зоне читателя (правило №25): «до 2 ноября». */
export function inviteExpiryLabel(expiresAt: string): string {
  const day = formatMoment(new Date(expiresAt), {
    day: 'numeric',
    month: 'long',
  });
  return `действует до ${day}`;
}

export function PendingInviteRow({
  invite,
  onAskRevoke,
  revokeFailed,
}: {
  invite: TherapyInvite;
  onAskRevoke: () => void;
  revokeFailed: boolean;
}) {
  const tr = useTr();
  const code = useCopyToClipboard();
  const link = useCopyToClipboard();
  return (
    <li
      style={{
        listStyle: 'none',
        minWidth: 0,
        padding: '12px 0',
        borderTop: '1px solid var(--line)',
      }}
    >
      <div style={name}>{invite.alias ?? 'Приглашение без имени'}</div>
      <div style={{ ...muted, marginTop: 2 }}>
        {invite.attachToId != null && 'Офлайн-карточка · '}
        <code style={{ ...inviteCodeStyle, font: 'var(--type-caption)' }}>
          {invite.code}
        </code>
        {' · '}
        {inviteExpiryLabel(invite.expiresAt)}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        <button
          type="button"
          className={quiet}
          onClick={() => void code.copy(invite.code)}
        >
          {code.copied ? 'Код скопирован' : 'Скопировать код'}
        </button>
        <button
          type="button"
          className={quiet}
          onClick={() => void link.copy(invite.url)}
        >
          {link.copied ? 'Ссылка скопирована' : 'Скопировать ссылку'}
        </button>
        <button type="button" className="ds-link" onClick={onAskRevoke}>
          Отозвать
        </button>
      </div>
      <CopyFailedHint show={code.failed || link.failed} />
      {revokeFailed && (
        <div role="alert" style={failedStyle}>
          {tr(
            'Не удалось отозвать. Попробуй ещё раз',
            'Не удалось отозвать. Попробуйте ещё раз',
          )}
        </div>
      )}
    </li>
  );
}
