import type { ReactNode } from 'react';
import { Disclosure, TAB_FOLD } from '../../../../shared/src/components/Disclosure';
import '../../styles/therapist-concept.css'; // tcp-fold-* — свёртка «Коротко» концептуализации

const ONE_COL = { ...TAB_FOLD, body: 'tcp-fold-body tab-fold-body' };

// Свёртка вкладки: «Не выражены 3 · ниже 4 из 6», «Карточки 2», «Схемы 8» со знаками групп. Тело — одной колонкой.
export function TabFold({ title, count, sub, signs, defaultOpen = false, children }: { title: string; count?: number; sub?: string; signs?: ReactNode; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <Disclosure classes={ONE_COL} defaultOpen={defaultOpen}
      title={<><span className="tcp-fold-title">{title}</span>{count !== undefined && <span className="tcp-fold-count">{count}</span>}</>}
      sub={<><span className="tcp-fold-signs" aria-hidden="true">{signs}</span>{sub && <span className="tcp-fold-sub">{sub}</span>}</>}>
      {children}
    </Disclosure>
  );
}
