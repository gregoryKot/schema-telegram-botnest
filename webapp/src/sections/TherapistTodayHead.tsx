import type { ReactNode } from 'react';
import { homeGreeting } from './today/helpers';
import { formatGreetingDate } from './today/greetingDate';

/** Приветствие — то же, что у клиентского «Сегодня» (одна механика); дата — только здесь. Под заголовком —
 *  строка счётчиков (children): без знака и колонок, как у «Клиентов». */
export function TherapistTodayHead({ displayName, children }: { displayName: string | null; children?: ReactNode }) {
  return (
    <div className="pp-block pp-block--head tt-head">
      <div className="pp-hero-body">
        <div className="ds-eyebrow">{formatGreetingDate()}</div>
        <h1 className="pp-hero-title">{homeGreeting(displayName ?? '')}</h1>
      </div>
      {children}
    </div>
  );
}
