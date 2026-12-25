import type { ReactNode } from 'react';
import { useGuide } from '../../../../shared/src/therapy/conceptGraph/guideLoader';
import { useTr } from '../../utils/addressForm';
import { BlankSection } from './blank/BlankSection';
import { OverviewClampText } from './OverviewClampText';

const REQUEST_LINES = 4;

function Concerns({ ids }: { ids: readonly string[] }) {
  const tr = useTr();
  const guide = useGuide();
  if (!guide) return null;
  const names = guide.buildConcernGuides(tr).filter((c) => ids.includes(c.id)).map((c) => c.name);
  return names.length > 0 ? <BlankSection sign="talk_past" title="Запрос"><p className="ov-note ov-plain">{names.join(' · ')}</p></BlankSection> : null;
}

/** Кто это и с чем пришёл: «Запрос» из концептуализации (текста нет — отмеченные запросы справочника) и «О клиенте». */
export function OverviewWho({ request, concernIds, memo }: { request: string; concernIds: readonly string[]; memo: ReactNode }) {
  if (!request && concernIds.length === 0 && !memo) return null;
  return (
    <div className="ov-who">
      {request
        ? <BlankSection sign="talk_past" title="Запрос"><OverviewClampText className="ov-plain" text={request} lines={REQUEST_LINES} /></BlankSection>
        : concernIds.length > 0 && <Concerns ids={concernIds} />}
      {memo}
    </div>
  );
}
