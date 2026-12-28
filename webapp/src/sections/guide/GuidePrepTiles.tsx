import type { CSSProperties } from 'react'; import { sheetVars } from '../../../../shared/src/theme/paperSheet';
import { api } from '../../api';
import { SignArt } from '../../components/art/SignArt';
import { PAPER_HUE, type PaperHue } from '../../../../shared/src/theme/entityLook';
import { CABINET_GUIDE_PREP_EVENT } from '../../../../shared/src/share/analyticsCabinetGuide';
import { findReferenceItem, type GuideSheetTarget } from './guideSheetRoute';
import type { Reference, ReferenceItem } from './guideReferenceModel';
import '../../styles/guide-reference.css';

/** Частые случаи перед сессией: подпись плитки словами терапевта и лист, который она открывает. */
export const PREP_TILES: (GuideSheetTarget & { title: string; hue: PaperHue })[] = [
  { kind: 'note', id: 'first_session', title: 'Первая встреча', hue: PAPER_HUE.straw },
  { kind: 'note', id: 'silent_client', title: 'Клиент молчит', hue: PAPER_HUE.sky },
  { kind: 'note', id: 'angry_client', title: 'Клиент злится', hue: PAPER_HUE.rose },
  { kind: 'note', id: 'advice_seeking', title: 'Клиент просит совета', hue: PAPER_HUE.teal },
  { kind: 'technique', id: 'chairwork', title: 'Работа со стульями', hue: PAPER_HUE.moss },
  { kind: 'phase', id: 'overview', title: 'Что дальше в терапии', hue: PAPER_HUE.plum },
];

/** Вкладка «Перед сессией»: крупные плитки со знаком листа. Листа в справочнике нет — плитки тоже нет. */
export function GuidePrepTiles({ data, onOpen }: { data: Reference; onOpen: (item: ReferenceItem) => void }) {
  return (
    <div className="gr-wrap">
      <div className="gr-prep">
        {PREP_TILES.map((tile) => {
          const item = findReferenceItem(data, tile);
          return item && (
            <button
              key={tile.id} type="button" className="pp-paper gr-tile" style={sheetVars(tile.hue) as CSSProperties}
              onClick={() => { api.trackEvent(CABINET_GUIDE_PREP_EVENT); onOpen(item); }}
            >
              {item.sign && <SignArt sign={item.sign} size="row" />}
              <span className="gr-tile-name">{tile.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
