import type { ReactNode } from 'react';
import { useGuide } from '../../../../shared/src/therapy/conceptGraph/guideLoader';
import { useTr } from '../../utils/addressForm';

/** Запроса словами нет — названия отмеченных запросов справочника (тексты справочника грузятся только тогда). */
function ConcernRequest({ ids }: { ids: readonly string[] }) {
  const tr = useTr(); const guide = useGuide();
  const names = guide?.buildConcernGuides(tr).filter((c) => ids.includes(c.id)).map((c) => c.name) ?? [];
  return names.length > 0 ? <p className="ov-req">{names.join(' · ')}</p> : null;
}

interface Props {
  request: string;
  concernIds: readonly string[];
  /** Заметка «О клиенте» на экране: без неё и запроса ряда нет. */
  memoShown: boolean;
  /** «О клиенте» — всегда в дереве: набранное не теряется ни при показе экрана, ни при первом сохранении. */
  children: ReactNode;
}

/** С чем пришёл: запрос крупно, под ним «О клиенте». */
export function OverviewWho({ request, concernIds, memoShown, children }: Props) {
  const empty = !request && concernIds.length === 0 && !memoShown;
  return (
    <div className="ov-who" hidden={empty}>
      {request ? <p className="ov-req">{request}</p> : concernIds.length > 0 && <ConcernRequest ids={concernIds} />}
      {children}
    </div>
  );
}
