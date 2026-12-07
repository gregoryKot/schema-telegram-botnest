import { Fragment } from 'react';
import { Skeleton, SkeletonLines } from '../../components/Skeleton';

/** Силуэт «Профиля» по форме контента: витрина — три заметки между линиями (pp-block--note cpf-tile), ритм дней,
 *  значки достижений. Классы — те же, что у живых блоков: на телефоне заметки ложатся строками, как настоящие. */
const TILE = (
  <div className="pp-block pp-block--note cpf-tile cpf-tile--skel">
    <Skeleton width="55%" height={24} radius={6} />
    <div className="cpf-tile-text"><SkeletonLines widths={['90%', '65%']} height={13} gap={8} /></div>
    <span className="cpf-tile-art"><span className="skel pp-art" style={{ display: 'block', borderRadius: 10 }} /></span>
  </div>
);
const ACH = (
  <div className="cpf-ach">
    <Skeleton width={54} height={54} radius={14} />
    <span className="cpf-ach-text"><Skeleton width="70%" height={13} radius={6} /><Skeleton width="95%" height={11} radius={6} /></span>
  </div>
);
export function ProfileSkeleton() {
  return (
    <div className="cpf-skeleton" aria-hidden="true">
      <div className="cpf-shelf cpf-shelf--n3">{[0, 1, 2].map((i) => <div key={i} className="cpf-shelf-item">{TILE}</div>)}</div>
      <div className="pp-block cpf-rhythm cpf-rhythm--two">
        <div className="cpf-rhythm-row"><Skeleton height={150} radius={16} /><Skeleton height={190} radius={16} /></div>
      </div>
      <div className="cpf-ach-grid cpf-skel-ach">{[0, 1, 2, 3, 4, 5].map((i) => <Fragment key={i}>{ACH}</Fragment>)}</div>
    </div>
  );
}
