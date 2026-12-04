import type { TherapyClientSummary, UserId } from '../api';
import { ClientCard } from '../components/therapist/ClientCard';
import { SignGroup } from '../components/schemaSheets/SignGroup';

const PLAIN = { hue: 25 } as const; // группа plain — без своей бумаги, оттенок не виден

/** Группа плиток клиентов «Сегодня» («Требуют внимания», «Остальные клиенты»); пустой группы нет вовсе. */
export function ClientGroup({ title, clients, today, onOpen }: {
  title: string; clients: TherapyClientSummary[]; today: string; onOpen: (id: UserId) => void;
}) {
  if (clients.length === 0) return null;
  return (
    <SignGroup look={PLAIN} title={title} label={title} headAs="h2" plain rowsClassName="gr-rows">
      {clients.map((c) => <ClientCard key={c.telegramId} client={c} today={today} onOpen={(x) => onOpen(x.telegramId)} />)}
    </SignGroup>
  );
}
