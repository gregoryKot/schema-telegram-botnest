import type { ModeMapMeta } from '../../api';
import { SignArt } from '../art/SignArt';
import { LineTabs } from '../LineTabs';
import { KIND_LOOK } from './kindLook';
import { KIND_META } from './mapKinds';
import { mapEditedLabel } from './mapMeta';

interface Props {
  maps: Pick<ModeMapMeta, 'id' | 'title' | 'kind' | 'updatedAt'>[];
  activeId: number | null;
  onPick: (id: number) => void;
}

/** Ряд карт компьютера: общие вкладки Книги; имя в одну строку с «…», соседние карты видны, лишнее — прокруткой. */
export function MapTabs({ maps, activeId, onPick }: Props) {
  const tabs = maps.map(m => ({
    id: String(m.id),
    title: `${m.title} — ${KIND_META[m.kind].label}`,
    label: (
      <>
        <SignArt sign={KIND_LOOK[m.kind].sign} size="nav" />
        <span className="mm2-tab-name">{m.title}</span>
        <span className="mm2-tab-date">{mapEditedLabel(m.updatedAt)}</span>
      </>
    ),
  }));
  return <LineTabs look="scroll" label="Карты" tabs={tabs} value={String(activeId)} onPick={id => onPick(Number(id))} />;
}
