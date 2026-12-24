import { useState } from 'react';
import { useTr } from '../utils/addressForm';
import type { CardClaim, CardClaims } from './cardClaims';

// Кнопки ответа на плашке сверки (CardClaimBanner). «Да» необратимо (разъединения нет),
// поэтому сначала второй шаг: что сольётся, кто увидит записи, что отменить нельзя.
const muted = {
  fontSize: '0.75rem',
  lineHeight: 1.5,
  color: 'var(--text-sub)',
};
const row = { display: 'flex', flexWrap: 'wrap', gap: 8 } as const;
const quiet = { minHeight: 44, padding: '0 10px' };

export function CardClaimAnswer({
  claim,
  claims,
  busy,
}: {
  claim: CardClaim;
  claims: CardClaims;
  busy: boolean;
}) {
  const tr = useTr();
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <div style={row}>
        <button
          type="button"
          className="ds-btn ds-btn--sm ds-btn--secondary"
          disabled={busy}
          onClick={() => setConfirming(true)}
        >
          Да, объединить
        </button>
        <button
          type="button"
          className="ds-link"
          style={quiet}
          disabled={busy}
          onClick={() => void claims.resolve(claim, false)}
        >
          Нет
        </button>
      </div>
    );
  }
  const card = claim.cardName ? `«${claim.cardName}»` : 'офлайн-карточка';
  const account = claim.clientName
    ? `аккаунта «${claim.clientName}»`
    : 'этого аккаунта';
  return (
    <div role="group" aria-label="Подтверждение объединения">
      <div
        style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--text)' }}
      >
        Объединить навсегда?
      </div>
      <ul style={{ ...muted, margin: '6px 0 10px', paddingLeft: 16 }}>
        <li>
          Карточка {card} исчезнет из списка: клиент останется один — с
          аккаунтом.
        </li>
        <li>
          Задания, заметки, карту режимов и концептуализацию увидит владелец{' '}
          {account} в своём приложении.
        </li>
        <li>
          {tr(
            'Отменить объединение нельзя, разделить их обратно не получится. Есть сомнения — сначала уточни у клиента, его ли это аккаунт.',
            'Отменить объединение нельзя, разделить их обратно не получится. Есть сомнения — сначала уточните у клиента, его ли это аккаунт.',
          )}
        </li>
      </ul>
      <div style={row}>
        <button
          type="button"
          className="ds-btn ds-btn--sm ds-btn--secondary"
          disabled={busy}
          onClick={() => void claims.resolve(claim, true)}
        >
          Объединить навсегда
        </button>
        <button
          type="button"
          className="ds-link"
          style={quiet}
          disabled={busy}
          onClick={() => setConfirming(false)}
        >
          Не сейчас
        </button>
      </div>
    </div>
  );
}
