// Книга стиля — отдельным чанком: остальным вкладкам админки она не нужна.
import { lazy, Suspense } from 'react';
import { SkeletonList } from '../../../components/Skeleton';

const StyleBookSection = lazy(() => import('./StyleBookSection').then((m) => ({ default: m.StyleBookSection })));

export function StyleBookTab() {
  return (
    <Suspense fallback={<SkeletonList rows={4} />}>
      <StyleBookSection />
    </Suspense>
  );
}
