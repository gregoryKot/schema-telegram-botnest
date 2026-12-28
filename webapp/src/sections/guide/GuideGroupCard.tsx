import type { CSSProperties } from 'react'; import { sheetVars } from '../../../../shared/src/theme/paperSheet';
import { Disclosure } from '../../../../shared/src/components/Disclosure';
import { SignGroup } from '../../components/schemaSheets/SignGroup';
import { hasEntry, useGuideClient } from '../../components/therapist/guide/guideClientContext';
import { PaperMark } from './GuidePaperMark';
import type { ReferenceGroup, ReferenceItem } from './guideReferenceModel';

/**
 * Карточка группы «Справочника» — та же бумажная карточка, что у потребности, плюс число записей и шеврон; тап раскрывает
 * записи на месте: простые строки на бумаге группы (только название), у группы с подгруппами — под сворачиваемыми подзаголовками (SignGroup fold).
 */
export function GuideGroupCard({ group: g, open, onToggle, onOpen }: { group: ReferenceGroup; open: boolean; onToggle: () => void; onOpen: (item: ReferenceItem) => void }) {
  const client = useGuideClient();
  const leafs = (items: ReferenceItem[]) => items.map((item) => (
    <button key={`${item.kind}:${item.id}`} type="button" data-id={`${item.kind}:${item.id}`} className="ds-list-row ds-list-row--hover ds-list-row--nav gr-leaf" onClick={() => onOpen(item)}>
      <span className="ds-list-title">{item.name}{hasEntry(client, item.kind, item.id) && <span className="gd-client-tag">у клиента</span>}</span>
    </button>
  ));
  return (
    <Disclosure
      open={open} onToggle={onToggle} style={sheetVars(g.look.hue) as CSSProperties} className={open ? 'is-open' : undefined}
      classes={{ root: 'pp-paper gr-fold', btn: 'ds-list-row ds-list-row--hover gr-row gr-row--paper gr-card', label: 'ds-list-body', chev: 'ds-fold-chev', body: 'gr-fold-body' }}
      lead={<PaperMark sign={g.look.sign} />}
      title={<><span className="ds-list-title">{g.title}</span>{g.hint && <span className="ds-list-sub">{g.hint}</span>}</>}
      sub={<span className="gr-count" aria-label={`записей: ${g.items.length}`}>{g.items.length}</span>}
    >
      {g.about?.map((p) => <p key={p} className="gr-fold-about">{p}</p>)}
      {g.sections
        ? g.sections.map((s) => <SignGroup key={s.title} look={{ hue: g.look.hue }} title={s.title} hint={s.hint} fold plain rowsClassName="gr-leafs">{leafs(s.items)}</SignGroup>)
        : <div className="gr-leafs">{leafs(g.items)}</div>}
    </Disclosure>
  );
}
