import type { ReactNode } from 'react';
import { useGuideCites } from './guideCites';
import { liftCites, splitParagraphs } from './guideTextModel';

/** Текст абзацами не длиннее потолка (guideTextModel.PARAGRAPH_MAX); короткий — как есть. `tail` — метки книг в конце последнего. */
export function Paras({ text, tail, block }: { text: string; tail?: ReactNode; block?: boolean }) {
  const parts = splitParagraphs(text);
  if (parts.length < 2 && !block) return <>{text}{tail}</>;
  return <>{parts.map((p, i) => <span key={i} className="gd-para">{p}{i === parts.length - 1 && tail}</span>)}</>;
}

/** Метки книг тихой строкой в конце абзаца; по умолчанию скрыты, включаются в «Источниках» листа (guideCites.ts). */
export function CiteTail({ cites }: { cites: string[] }) {
  const shown = useGuideCites();
  return shown && cites.length ? <>{' '}<span className="gd-cite">{cites.join(' · ')}</span></> : null;
}

/** Текст листа: метки книг «[Кембридж, гл. 8]» уходят из фразы в конец абзаца. */
export function Cited({ text }: { text: string }) {
  const lifted = liftCites(text);
  return <Paras text={lifted.text} tail={<CiteTail cites={lifted.cites} />} />;
}
