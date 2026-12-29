import type { ReactNode } from 'react';
import { Disclosure, DS_FOLD } from '../components/Disclosure';
import { useTr } from '../utils/addressForm';
import { moreLabel } from '../utils/moreLabel';
import { PendingInviteRow } from './PendingInviteRow';
import type { PendingInvites, TherapyInvite } from './therapyInvites';

// Плитка «Ждут подключения» в кабинете терапевта: приглашённый из «Новый клиент» виден до подключения
// под именем, которое ввёл терапевт. Пока грузится — ничего; сбой ≠ пусто — `failure`, а не тишина.
const SHOWN = 4; // остальные — под «ещё N»
const list = { margin: '8px 0 0', padding: 0 };

export function PendingInvitesList({
  pending,
  className,
  art,
  failure,
  onAskRevoke,
}: {
  pending: PendingInvites;
  className?: string;
  art?: ReactNode;
  failure: (text: string) => ReactNode;
  /** Подтверждение отзыва — окном сайта, поэтому спрашивает вызывающий. */
  onAskRevoke: (invite: TherapyInvite) => void;
}) {
  const tr = useTr();
  const { invites, revokeFailed } = pending;
  if (invites === undefined) return null;
  if (invites === null) {
    const text = tr(
      'Не удалось загрузить приглашения, которые ждут подключения. Проверь связь и открой кабинет заново',
      'Не удалось загрузить приглашения, которые ждут подключения. Проверьте связь и откройте кабинет заново',
    );
    return <>{failure(text)}</>;
  }
  if (invites.length === 0) return null;
  const rows = invites.map((i) => (
    <PendingInviteRow
      key={i.id}
      invite={i}
      onAskRevoke={() => onAskRevoke(i)}
      revokeFailed={revokeFailed === i.id}
    />
  ));
  return (
    <section className={className} aria-label="Ждут подключения">
      <span className="gr-mark">{art}</span>
      <span className="ds-list-body">
        <span className="ds-list-title">
          Ждут подключения · {invites.length}
        </span>
        <ul className="tc-invite-rows" style={list}>
          {rows.slice(0, SHOWN)}
        </ul>
        {rows.length > SHOWN && (
          <Disclosure classes={DS_FOLD} title={moreLabel(rows.length - SHOWN)}>
            <ul className="tc-invite-rows" style={list}>
              {rows.slice(SHOWN)}
            </ul>
          </Disclosure>
        )}
      </span>
    </section>
  );
}
