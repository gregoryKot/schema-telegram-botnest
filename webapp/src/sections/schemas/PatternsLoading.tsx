import { PatternsHeroSkeleton } from './PatternsTopCards';
import { ExpressedCard } from './ExpressedCard';
import { MineGroupsSkeleton } from './MineGroupsSkeleton';

/** «Паттерны», пока данные в пути: герой, свои группы (на вкладке схем — и выраженные) силуэтом, без кнопок (patternsPending). */
export function PatternsLoading({ hero, schemas }: { hero: boolean; schemas: boolean }) {
  return (
    <>
      {hero && <PatternsHeroSkeleton />}
      {schemas && <ExpressedCard loading ysqSchemaIds={[]} ysqScores={{}} completedAt={null} onOpenSchema={() => {}} />}
      <MineGroupsSkeleton />
    </>
  );
}
