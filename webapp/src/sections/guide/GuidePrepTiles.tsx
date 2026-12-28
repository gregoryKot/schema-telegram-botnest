import { api } from '../../api';
import { useGuideClient } from '../../components/therapist/guide/guideClientContext';
import { CABINET_GUIDE_PREP_EVENT } from '../../../../shared/src/share/analyticsCabinetGuide';
import { referenceRows } from './GuideReferenceList';
import { findReferenceEntry, type GuideSheetTarget } from './guideSheetRoute';
import type { Reference, ReferenceItem } from './guideReferenceModel';

/** Частые случаи перед сессией: название и суть карточки словами терапевта и лист, который она открывает. */
export const PREP_TILES: (GuideSheetTarget & { title: string; sub: string })[] = [
  { kind: 'note', id: 'first_session', title: 'Первая встреча', sub: 'Клиент уходит с опытом, что его услышали' },
  { kind: 'note', id: 'silent_client', title: 'Клиент молчит', sub: 'Чаще всего это Отстранённый или Избегающий Защитник' },
  { kind: 'note', id: 'angry_client', title: 'Клиент злится', sub: 'Сначала прояснить злость и признать её понятной' },
  { kind: 'note', id: 'advice_seeking', title: 'Клиент просит совета', sub: 'Просьба ещё не говорит о схеме Зависимости' },
  { kind: 'technique', id: 'chairwork', title: 'Работа со стульями', sub: 'Каждой части клиента — свой стул и голос' },
  { kind: 'phase', id: 'overview', title: 'Что дальше в терапии', sub: 'Фазы показывают направление работы' },
];

/** Карточки «Перед сессией» — те же, что на остальных вкладках: оттенок и знак берутся у листа и его группы. Листа нет — карточки нет. */
export function prepItems(data: Reference): ReferenceItem[] {
  return PREP_TILES.flatMap((tile) => {
    const entry = findReferenceEntry(data, tile);
    return entry ? [{ ...entry.item, name: tile.title, sub: tile.sub, step: undefined, hue: entry.item.hue ?? entry.group.look.hue, sign: entry.item.sign ?? entry.group.look.sign }] : [];
  });
}

export function GuidePrepTiles({ data, onOpen }: { data: Reference; onOpen: (item: ReferenceItem) => void }) {
  const client = useGuideClient();
  const open = (item: ReferenceItem) => { api.trackEvent(CABINET_GUIDE_PREP_EVENT); onOpen(item); };
  return (
    <div className="gr-wrap">
      <div className="gr-list gr-list--tiles">
        <div className="gr-rows">{referenceRows({ items: prepItems(data) }, open, client)}</div>
      </div>
    </div>
  );
}
