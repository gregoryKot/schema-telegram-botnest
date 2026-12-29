// Силуэт «Полной концептуализации» на её же сетке (.fc): оглавление из восьми глав и вопрос со строками ответа.
// На телефоне открывается оглавление: вопрос прячет data-view. Стили приехали со входом (FullConceptEntry).
import { Skeleton } from '../../Skeleton';
import { FC_SCREEN_CHAPTERS } from './fcChapterList';
import { times } from '../shapeMemory';

export function FullConceptSkeleton() {
  return (
    <div className="fc" data-view="toc" data-testid="full-concept-skeleton" aria-busy="true">
      <div className="fc-aside">
        <div className="fc-toc">
          {FC_SCREEN_CHAPTERS.map((c, i) => (
            <div key={c.id} className={i === 0 ? 'fc-toc-item fc-sk-first' : 'fc-toc-item fc-sk-item'}>
              <Skeleton width={40} height={40} radius="50%" /><Skeleton width="56%" height={16} />
            </div>
          ))}
        </div>
        <div className="fc-aside-links">{[150, 142].map((w) => <div key={w} className="fc-sk-link"><Skeleton width={w} height={14} /></div>)}</div>
        <div className="fc-resume"><Skeleton height={52} radius="var(--r-pill)" /></div>
      </div>
      <div className="fc-main">
        <div className="fc-eyebrow"><Skeleton width={160} height={14} /></div>
        <div className="fc-segments">{times(4).map((i) => <span key={i} />)}</div>
        <div className="fc-head"><Skeleton width={40} height={40} radius="50%" /><Skeleton width="min(70%, 316px)" height={20} /></div>
        <div className="fc-sk-hint"><Skeleton width="80%" height={14} /></div>
        <div className="fc-sk-help"><Skeleton width={110} height={14} /></div>
        {times(14).map((i) => <div key={i} className="fc-line"><Skeleton width={`${40 - (i % 3) * 8}%`} height={16} /></div>)}
        <div className="fc-nav"><Skeleton width={130} height={44} radius="var(--r-pill)" /><Skeleton width={128} height={44} radius="var(--r-pill)" /></div>
      </div>
    </div>
  );
}
