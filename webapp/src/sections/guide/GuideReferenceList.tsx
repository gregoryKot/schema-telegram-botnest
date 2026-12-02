import { useEffect, useRef, type CSSProperties } from 'react';
import { SignArt } from '../../components/art/SignArt';
import { SignGroup } from '../../components/schemaSheets/SignGroup';
import { GlyphArrowLeft } from '../../components/exercises/ExGlyphs';
import { hasEntry, useGuideClient, type GuideClientContextValue } from '../../components/therapist/guide/guideClientContext';
import { useHistorySheet } from '../../hooks/useHistorySheet';
import type { ReferenceGroup, ReferenceItem, ReferenceLayout } from './guideReferenceModel';
import type { GroupDrill } from './useGroupDrill';
import '../../styles/guide-reference.css';

type Open = (item: ReferenceItem) => void;
const paper = (hue: number) => ({ '--h': hue } as CSSProperties);
/** Знак карточки: номер фазы над знаком листа. */
const paperMark = (item: Pick<ReferenceItem, 'step' | 'sign'>) => (
  <span className="gr-mark">
    {item.step && <span className="gr-step">{item.step}</span>}
    {item.sign && <SignArt sign={item.sign} size="row" />}
  </span>
);
/** Записи группы: с оттенком — бумажная карточка (знак, название, суть), без оттенка — строка со знаком. */
const rows = (g: Pick<ReferenceGroup, 'items'>, onOpen: Open, client: GuideClientContextValue | null) => g.items.map((item) => (
  <button
    key={`${item.kind}:${item.id}`} type="button"
    className={`ds-list-row ds-list-row--hover gr-row${item.hue === undefined ? '' : ' pp-paper gr-row--paper'}`}
    style={item.hue === undefined ? undefined : paper(item.hue)} onClick={() => onOpen(item)}
  >
    {item.hue !== undefined ? paperMark(item) : <span className={`pp-row-art${item.step ? ' gr-step' : ''}`}>{item.step ?? (item.sign && <SignArt sign={item.sign} size="row" />)}</span>}
    <span className="ds-list-body">
      <span className="ds-list-title">{item.name}{hasEntry(client, item.kind, item.id) && <span className="gd-client-tag">у клиента</span>}</span>
      {item.sub && <span className="ds-list-sub">{item.sub}</span>}
    </span>
    <span className="ds-chev" aria-hidden="true" />
  </button>
));

/** Раскрытая группа: «назад» к карточкам (и «Назад» браузера — запись истории), шапка группы, записи карточками. */
function GuideGroupView({ group, back, drill, onOpen }: { group: ReferenceGroup; back: string; drill: GroupDrill; onOpen: Open }) {
  const client = useGuideClient();
  const goBack = useHistorySheet(drill.close);
  const root = useRef<HTMLElement>(null);
  const backRef = drill.back;
  useEffect(() => { backRef.current = goBack; return () => { backRef.current = null; }; });
  useEffect(() => { root.current?.scrollIntoView?.({ block: 'start' }); }, []); // карточка могла быть внизу сетки
  return (
    <section ref={root} className="gr-group" aria-label={group.title} style={paper(group.look.hue)}>
      <button type="button" className="ds-back gr-back" onClick={() => goBack()}><GlyphArrowLeft />{back}</button>
      <header className="pp-paper gr-group-head">
        {group.look.sign && <span className="gr-mark" aria-hidden="true"><SignArt sign={group.look.sign} size="row" /></span>}
        <div className="gr-group-text">
          <h2 className="gr-group-name">{group.title}</h2>
          {group.hint && <p className="gr-group-hint">{group.hint}</p>}
          {group.about && <p className="gr-group-about">{group.about}</p>}
        </div>
      </header>
      <div className="gr-rows">{rows(group, onOpen, client)}</div>
    </section>
  );
}

/** Карточка группы: знак, название, подпись простыми словами и число записей; тап раскрывает группу. */
const groupCard = (g: ReferenceGroup, onPick: (key: string) => void) => (
  <button key={g.key} type="button" className="ds-list-row ds-list-row--hover gr-row pp-paper gr-row--paper gr-card" style={paper(g.look.hue)} onClick={() => onPick(g.key)}>
    {paperMark({ sign: g.look.sign })}
    <span className="ds-list-body">
      <span className="ds-list-title">{g.title}</span>
      {g.hint && <span className="ds-list-sub">{g.hint}</span>}
    </span>
    <span className="gr-count" aria-label={`записей: ${g.items.length}`}>{g.items.length}</span>
  </button>
);

/**
 * Список «Справочника» (guide-reference.css). `cards` — сетка карточек групп, тап раскрывает группу на месте сетки
 * (`drill` — какая раскрыта, `back` — подпись «назад»); `tiles` — листы сразу карточками под подписью группы; `rows` — поиск.
 */
export function GuideReferenceList({ groups, layout, onOpen, drill, back = 'Все группы' }: {
  groups: ReferenceGroup[]; layout: ReferenceLayout; onOpen: Open; drill?: GroupDrill; back?: string;
}) {
  const client = useGuideClient();
  const opened = layout === 'cards' && drill ? groups.find((g) => g.key === drill.key) : undefined;
  return (
    <div className="gr-wrap">{/* контейнер для @container: колонки зависят от ширины списка, а не окна */}
      <div className={`gr-list gr-list--${layout}`}>
        {opened && drill ? <GuideGroupView key={opened.key} group={opened} back={back} drill={drill} onOpen={onOpen} />
          : layout === 'cards' && drill ? <div className="gr-rows">{groups.map((g) => groupCard(g, drill.open))}</div>
          : groups.map((g) => (
            <SignGroup key={g.key} look={{ hue: g.look.hue }} title={g.title} hint={g.hint} label={g.title} headAs="h2" plain rowsClassName="gr-rows">
              {rows(g, onOpen, client)}
            </SignGroup>
          ))}
      </div>
    </div>
  );
}
