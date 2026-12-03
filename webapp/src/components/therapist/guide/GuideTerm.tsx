import type { ReactNode } from 'react';
import { hasGuideEntry, useGuideTermOpen, type GuideTermRef } from './guideTermContext';
import '../../../styles/therapist-concept.css'; // cg-link (concept-graph.css подключается оттуда)

/**
 * Имя сущности схема-терапии в карточке клиента: тап открывает её запись справочника. Вид — тихая ссылка `cg-link`
 * (цвет текста, линия по наведению, на телефоне — в покое; зона ≥44). Записи или карточки вокруг нет — обычный текст.
 */
export function GuideTerm({ kind, id, stop, children }: GuideTermRef & { children: ReactNode; /** Имя внутри нажимаемой строки: тап строке не достаётся. */ stop?: boolean }) {
  const open = useGuideTermOpen();
  if (!open || !hasGuideEntry({ kind, id })) return <>{children}</>;
  return <button type="button" className="cg-link" onClick={(e) => { if (stop) e.stopPropagation(); open({ kind, id }); }}>{children}</button>;
}
