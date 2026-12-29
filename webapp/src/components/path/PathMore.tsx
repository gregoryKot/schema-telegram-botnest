import type { ReactNode } from 'react';
import { Disclosure, DS_FOLD } from '../../../../shared/src/components/Disclosure';
import '../../styles/path.css';

/** Раскрывашка-пояснение «Подробнее …» экранов пути. `body` — класс тела под своё наполнение. */
export function PathMore({ title, body, keepMounted, children }: {
  title: string; body: string; keepMounted?: boolean; children: ReactNode;
}) {
  return (
    <Disclosure title={title} keepMounted={keepMounted} className="fold-card pt-more"
      classes={{ ...DS_FOLD, body: `${DS_FOLD.body} ${body}` }}>
      {children}
    </Disclosure>
  );
}
