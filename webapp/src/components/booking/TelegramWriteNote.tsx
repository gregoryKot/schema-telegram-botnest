import { AUTHOR_TG } from '../../../../shared/src/utils/therapistContact';
import { ExternalLink } from '../../host/ExternalLink';
import { linkBtn } from './linkButtonStyle';

/** Выход из расписания в чат автора: времени нет, оно не подошло или не загрузилось. */
export function TelegramWriteNote({ lead, onClick }: { lead: string; onClick?: () => void }) {
  return (
    <p style={{ fontSize: 14, color: 'var(--text-faint)', lineHeight: 1.6, margin: 0 }}>
      {lead} <ExternalLink href={AUTHOR_TG} className="bk-link" style={linkBtn} onClick={onClick}>Напишите мне в Telegram</ExternalLink> – подберём вместе.
    </p>
  );
}
