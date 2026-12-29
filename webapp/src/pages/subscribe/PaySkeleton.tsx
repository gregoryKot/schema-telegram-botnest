import type { CSSProperties } from 'react';
import { FinalCorners } from '../../components/art/SceneParts';
import { Skeleton, SkeletonLines } from '../../components/Skeleton';
import { PAY_HUE } from './payHue';
import { PayLayout } from './PayLayout';

/** Загрузка — силуэт того, что придёт: лист-герой и форма (плитки тарифов, поле, согласие, кнопка, перечень) или
 *  управление (строка списания, кнопка). Рисунок и «На главную» — настоящие; «Загружаем…» — для чтения с экрана. */
export function PaySkeleton({ shape }: { shape: 'form' | 'manage' }) {
  const form = shape === 'form';
  const hero = (
    <div className={`pp-paper pa-sheet ap-sheet ap-skel-sheet${form ? '' : ' ap-sheet--short'}`} style={{ '--h': PAY_HUE } as CSSProperties}>
      <Skeleton width={72} height={12} />
      <SkeletonLines widths={form ? ['86%', '64%'] : ['70%']} height={24} />
      <SkeletonLines widths={form ? ['94%', '100%', '72%'] : ['90%']} />
      <FinalCorners hue={PAY_HUE} />
    </div>
  );
  return (
    <div className="ap-skel" role="status" aria-label="Загружаем…" aria-busy="true">
      <PayLayout hero={hero}>
        {form ? (
          <>
            <div className="ap-plans">{[0, 1].map((k) => (
              <div key={k} className="ap-plan"><div className="ap-plan-top"><Skeleton width={56} height={14} /></div><Skeleton width="72%" height={24} /></div>
            ))}</div>
            <Skeleton height={56} radius="var(--r-16)" />
            <div className="ap-consent"><Skeleton width={20} height={20} radius="var(--r-4)" style={{ flexShrink: 0 }} /><SkeletonLines widths={['min(280px, 60vw)', 'min(200px, 44vw)']} height={14} gap={12} /></div>
          </>
        ) : <Skeleton height={52} radius="var(--r-16)" />}
        <Skeleton height={52} radius="var(--r-pill)" />
        {form && <SkeletonLines widths={['58%', '78%', '40%', '34%']} height={14} gap={28} />}
      </PayLayout>
    </div>
  );
}
