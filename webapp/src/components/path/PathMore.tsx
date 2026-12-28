import type { ReactNode } from 'react';
import { GlyphChevron } from '../exercises/ExGlyphs';
import { Disclosure } from '../../../../shared/src/components/Disclosure';
import '../../styles/path.css';

/** Тихая раскрывашка «Подробнее …» экранов пути. `body` — класс тела под своё наполнение. */
export function PathMore({ title, body, keepMounted, children }: {
  title: string; body: string; keepMounted?: boolean; children: ReactNode;
}) {
  return (
    <Disclosure title={title} chev={<GlyphChevron />} keepMounted={keepMounted}
      classes={{ root: 'pt-more', btn: 'pt-more-btn', label: '', chev: 'pt-more-chev', body }}>
      {children}
    </Disclosure>
  );
}
