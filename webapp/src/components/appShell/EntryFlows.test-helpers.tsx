import type { ComponentProps, ReactNode } from 'react';
import { useEntryGate } from '../firstEntry/useEntryGate';
import { EntryFlows } from './EntryFlows';

/** Очередь входов как в AppShell: пока решения нет — силуэт, потом кабинет (`children`) и окна над ним. */
export function EntryHost({ children, ready = true, ...flows }: Omit<ComponentProps<typeof EntryFlows>, 'entry'> & { children?: ReactNode; ready?: boolean }) {
  const entry = useEntryGate(ready);
  if (!ready || entry.hold) return <div data-testid="silhouette" />;
  return <>{children}<EntryFlows entry={entry} {...flows} /></>;
}
