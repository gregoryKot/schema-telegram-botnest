import { Skeleton, SkeletonLines } from '../../components/Skeleton';

/** Загрузка /tests — та же плитка: место под картинку, название и две строки подписи. */
export function TestsSkeleton() {
  return (
    <div className="pl2-quiz-list" aria-label="Тесты загружаются">
      {[0, 1, 2].map((k) => (
        <div key={k} aria-hidden="true" className="pp-paper pl2-quiz-row pl2-quiz-skel">
          <span className="pl2-quiz-sign" />
          <div className="pl2-card pl2-quiz-row-body">
            <Skeleton width="min(240px, 70%)" height={22} />
            <SkeletonLines widths={['min(420px, 96%)', 'min(160px, 44%)']} />
          </div>
        </div>
      ))}
    </div>
  );
}
