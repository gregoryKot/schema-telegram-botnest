import { useState } from 'react';
import { useTr } from '../../utils/addressForm';

// «Перестать быть специалистом» с подтверждением — тихая опасная ссылка под листами
// (DataSection), перед «Удалить аккаунт»: опасные действия стоят вместе внизу листа (b25).
// Раньше была первой заметной кнопкой листа, в «Режиме». После «Снять роль» родитель
// закрывает лист и уводит в /today.
export function ResignTherapistBlock({ onResign }: { onResign: () => Promise<void> | void }) {
  const tr = useTr();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!confirm) return <button type="button" className="ds-link ds-link--danger st-act" onClick={() => setConfirm(true)}>Перестать быть специалистом</button>;
  return (
    <div className="st-body-block">
      <div className="st-text">
        {tr(
          'Роль специалиста будет снята: кабинет и доступ к данным клиентов пропадут. Свои данные не теряешь. Заявку можно подать заново.',
          'Роль специалиста будет снята: кабинет и доступ к данным клиентов пропадут. Свои данные не теряете. Заявку можно подать заново.',
        )}
      </div>
      <div className="st-actions">
        <button type="button" className="ds-link st-act" disabled={busy} onClick={() => setConfirm(false)}>
          Отмена
        </button>
        <button className="ds-btn ds-btn--danger" disabled={busy} aria-busy={busy || undefined}
          onClick={() => { setBusy(true); void (async () => { try { await onResign(); setConfirm(false); } finally { setBusy(false); } })(); }}>
          {busy ? 'Снимаю…' : 'Снять роль'}
        </button>
      </div>
    </div>
  );
}
