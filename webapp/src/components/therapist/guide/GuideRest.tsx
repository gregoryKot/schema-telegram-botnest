import type { ReactNode } from 'react';
import { Disclosure, DS_FOLD } from '../../../../../shared/src/components/Disclosure';

/** Хвост длинного раздела под раскрывашкой с числом (splitShown). */
export function GuideRest({ count, children }: { count: number; children: ReactNode }) {
  return count > 0 && <Disclosure classes={DS_FOLD} title={`Ещё ${count}`}>{children}</Disclosure>;
}
