import type { ReactNode } from 'react';
import { homeGreeting } from './today/helpers';
import { formatGreetingDate } from './today/greetingDate';

/** Шапка «Сегодня» терапевта (#1840, П2): eyebrow с датой, serif-приветствие (одна механика с клиентским
 *  «Сегодня»), под ним — счётчики строкой (`children`). */
export function TherapistTodayHead({ displayName, children }: { displayName: string | null; children?: ReactNode }) {
  return (
    <div className="pp-block pp-block--head tt-head">
      <div className="ds-eyebrow">{formatGreetingDate()}</div>
      <h1 className="pp-hero-title">{homeGreeting(displayName ?? '')}</h1>
      {children}
    </div>
  );
}
