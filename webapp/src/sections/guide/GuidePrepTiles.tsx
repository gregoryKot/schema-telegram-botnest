import { api } from '../../api';
import { CABINET_GUIDE_PREP_EVENT } from '../../../../shared/src/share/analyticsCabinetGuide';
import { ReferenceRows } from './GuideReferenceList';
import { findReferenceEntry } from './guideSheetRoute';
import { PREP_TILES } from './guideTabs';
import type { Reference, ReferenceItem } from './guideReferenceModel';

/** Карточки «Перед сессией» — те же, что на остальных вкладках: оттенок и знак берутся у листа и его группы. Листа нет — карточки нет. */
function prepItems(data: Reference): ReferenceItem[] {
  return PREP_TILES.flatMap((tile) => {
    const entry = findReferenceEntry(data, tile);
    return entry ? [{ ...entry.item, name: tile.title, sub: tile.sub, step: undefined, hue: entry.item.hue ?? entry.group.look.hue, sign: entry.item.sign ?? entry.group.look.sign }] : [];
  });
}

export function GuidePrepTiles({ data, onOpen }: { data: Reference; onOpen: (item: ReferenceItem) => void }) {
  const open = (item: ReferenceItem) => { api.trackEvent(CABINET_GUIDE_PREP_EVENT); onOpen(item); };
  return (
    <div className="gr-wrap">
      <div className="gr-list gr-list--tiles">
        <div className="gr-rows"><ReferenceRows items={prepItems(data)} onOpen={open} /></div>
      </div>
    </div>
  );
}
