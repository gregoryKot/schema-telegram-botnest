import { AUTHOR_TG } from '../../../../shared/src/utils/therapistContact';
import { ExternalLink } from '../../host/ExternalLink';
import { linkBtn } from './linkButtonStyle';

/** Выход из расписания в чат автора: времени нет, оно не подошло или не загрузилось. */
export function TelegramWriteNote({ lead, link = 'Напишите мне в Telegram', onClick }: { lead: string; link?: string; onClick?: () => void }) {
  return (
    <p style={{ fontSize: '0.875rem', color: 'var(--text-faint)', lineHeight: 1.6, margin: 0 }}>
      {lead} <ExternalLink href={AUTHOR_TG} className="bk-link" style={linkBtn} onClick={onClick}>{link}</ExternalLink> – подберём вместе.
    </p>
  );
}
