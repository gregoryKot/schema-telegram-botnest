// Кнопка «Поделиться» у ссылки-приглашения клиенту: открывает карточку
// приглашения (сама ссылка уходит текстом рядом с картинкой).
import { useState } from 'react';
import { ShareCardSheet } from './ShareCardSheet';
import { therapistInviteShare } from '../../../shared/src/share/cards/inviteShare';
import type { TherapistInviteLinks } from '../../../shared/src/share/shareTexts';

/** В сообщении — сайт, код и Telegram второй строкой (аудит 2026-11, U3). Квитанция «Новый клиент» — с label «Отправить клиенту». */
export function TherapistInviteShare({ invite, label = 'Поделиться', className = 'ds-btn ds-btn--sm ds-btn--secondary' }: { invite: TherapistInviteLinks; label?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  if (!invite.url) return null;
  return (
    <>
      {/* Малая кнопка 40, под пальцем 44 (блок тап-целей cabinet.css). */}
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      {open && (
        <ShareCardSheet
          {...therapistInviteShare(invite)}
          onClose={() => setOpen(false)}
          zIndex={400}
        />
      )}
    </>
  );
}
