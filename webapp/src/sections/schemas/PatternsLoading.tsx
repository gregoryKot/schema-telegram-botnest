import { PatternsHeroSkeleton } from './PatternsTopCards';
import { ExpressedCard } from './ExpressedCard';
import { MineGroupsSkeleton } from './MineGroupsSkeleton';

/** «Паттерны», пока данные в пути: герой, выраженные и свои группы силуэтом, без кнопок (patternsPending). */
export function PatternsLoading({ hero }: { hero: boolean }) {
  return (
    <>
      {hero && <PatternsHeroSkeleton />}
      <ExpressedCard loading ysqSchemaIds={[]} ysqScores={{}} completedAt={null} onOpenSchema={() => {}} />
      <MineGroupsSkeleton />
    </>
  );
}
