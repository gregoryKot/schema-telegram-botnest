import type { ReactNode } from 'react';

/** Подпись и ответ строки таблицы визитки. */
export const SumText = ({ label, answer }: { label: string; answer: ReactNode }) => (
  <span className="pq-sum-text">
    <span className="pq-label">{label}</span>
    <span className="pq-answer">{answer}</span>
  </span>
);

/** Строка-ссылка той же таблицы: вместо «+» стрелка. Стрелка нарисована: в начертании Unbounded её нет. */
export function PlaqueLinkRow({ label, answer, href, onClick }: { label: string; answer: ReactNode; href: string; onClick?: () => void }) {
  return (
    <div className="pq-row">
      <a className="pq-sum" href={href} onClick={onClick}>
        <SumText label={label} answer={answer} />
        <span className="pq-sign" aria-hidden>
          <svg width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" strokeWidth="1.9"><path d="M0 6h16.5M11 .8 16.5 6 11 11.2" /></svg>
        </span>
      </a>
    </div>
  );
}
