import { useState, type CSSProperties } from 'react';
import { SignArt } from '../../components/art/SignArt';
import { SignGroup } from '../../components/schemaSheets/SignGroup';
import { hasEntry, useGuideClient, type GuideClientContextValue } from '../../components/therapist/guide/guideClientContext';
import { GuideGroupCard } from './GuideGroupCard';
import { PaperMark } from './GuidePaperMark';
import type { ReferenceGroup, ReferenceItem, ReferenceLayout } from './guideReferenceModel';
import { Hit } from '../../components/commandPalette/Hit'; import '../../styles/guide-reference.css';

type Open = (item: ReferenceItem) => void;
const paper = (hue: number) => ({ '--h': hue } as CSSProperties);
/** Листы вкладки и выдача поиска: с оттенком — бумажная карточка (знак, название, суть), без оттенка — строка со знаком. */
const rows = (g: Pick<ReferenceGroup, 'items'>, onOpen: Open, client: GuideClientContextValue | null, hl = '') => g.items.map((item) => (
  <button
    key={`${item.kind}:${item.id}`} type="button" data-id={`${item.kind}:${item.id}`}
    className={`ds-list-row ds-list-row--hover gr-row${item.hue === undefined ? '' : ' pp-paper gr-row--paper'}`}
    style={item.hue === undefined ? undefined : paper(item.hue)} onClick={() => onOpen(item)}
  >
    {item.hue !== undefined ? <PaperMark step={item.step} sign={item.sign} /> : <span className={`pp-row-art${item.step ? ' gr-step' : ''}`}>{item.step ?? (item.sign && <SignArt sign={item.sign} size="row" />)}</span>}
    <span className="ds-list-body">
      <span className="ds-list-title"><Hit text={item.name} query={hl} />{hasEntry(client, item.kind, item.id) && <span className="gd-client-tag">у клиента</span>}</span>
      {item.sub && <span className="ds-list-sub"><Hit text={item.sub} query={hl} /></span>}
    </span>
    <span className="ds-chev" aria-hidden="true" />
  </button>
));

/**
 * Список «Справочника» (guide-reference.css). `cards` — сетка карточек групп, тап раскрывает записи группы в самой карточке
 * (открыта одна); `tiles` — листы сразу карточками под подписью группы; `rows` — поиск, совпавшее подсвечено (`highlight`, Hit).
 */
export function GuideReferenceList({ groups, layout, onOpen, highlight, openGroup = null, onToggleGroup }: { groups: ReferenceGroup[]; layout: ReferenceLayout; onOpen: Open; highlight?: string; openGroup?: string | null; onToggleGroup?: (key: string | null) => void }) {
  const client = useGuideClient();
  const [openKey, setOpenKey] = useState(openGroup);
  return (
    <div className="gr-wrap">{/* контейнер для @container: колонки зависят от ширины списка, а не окна */}
      <div className={`gr-list gr-list--${layout}`}>
        {layout === 'cards' ? (
          <div className="gr-rows">
            {groups.map((g) => (
              <GuideGroupCard key={g.key} group={g} open={openKey === g.key} onToggle={() => { const next = openKey === g.key ? null : g.key; setOpenKey(next); onToggleGroup?.(next); }} onOpen={onOpen} />
            ))}
          </div>
        ) : groups.map((g) => (
          <SignGroup key={g.key} look={{ hue: g.look.hue }} title={g.title} hint={g.hint} label={g.title} headAs="h2" plain rowsClassName="gr-rows">
            {rows(g, onOpen, client, highlight)}
          </SignGroup>
        ))}
      </div>
    </div>
  );
}
