import type { CSSProperties } from 'react';
import { Disclosure } from '../../../../shared/src/components/Disclosure';
import { hasEntry, useGuideClient } from '../../components/therapist/guide/guideClientContext';
import { PaperMark } from './GuidePaperMark';
import type { ReferenceGroup, ReferenceItem } from './guideReferenceModel';

/**
 * Карточка группы «Справочника» — та же бумажная карточка, что у потребности, плюс число записей и шеврон; тап раскрывает
 * записи на месте: простые строки на бумаге группы (только название), у группы с подгруппами — под тихими подзаголовками.
 * `records` — записи клиента (вкладка «Концептуализация»): под названием его слова (`sub`), метки «у клиента» нет.
 */
export function GuideGroupCard({ group: g, open, onToggle, onOpen, records }: { group: ReferenceGroup; open: boolean; onToggle: () => void; onOpen: (item: ReferenceItem) => void; records?: boolean }) {
  const client = useGuideClient();
  const leafs = (items: ReferenceItem[]) => items.map((item) => (
    <button key={`${item.kind}:${item.id}`} type="button" className={`ds-list-row ds-list-row--hover ds-list-row--nav gr-leaf${records ? ' gr-leaf--record' : ''}`} onClick={() => onOpen(item)}>
      {records ? (
        <span className="ds-list-body">
          <span className="ds-list-title">{item.name}</span>
          {item.sub && <span className="ds-list-sub">{item.sub}</span>}
        </span>
      ) : (
        <span className="ds-list-title">{item.name}{hasEntry(client, item.kind, item.id) && <span className="gd-client-tag">у клиента</span>}</span>
      )}
    </button>
  ));
  return (
    <Disclosure
      open={open} onToggle={onToggle} style={{ '--h': g.look.hue } as CSSProperties} className={open ? 'is-open' : undefined}
      classes={{ root: 'pp-paper gr-fold', btn: 'ds-list-row ds-list-row--hover gr-row gr-row--paper gr-card', label: 'ds-list-body', chev: 'ds-fold-chev', body: 'gr-fold-body' }}
      lead={<PaperMark sign={g.look.sign} />}
      title={<><span className="ds-list-title">{g.title}</span>{g.hint && <span className="ds-list-sub">{g.hint}</span>}</>}
      sub={<span className="gr-count" aria-label={`записей: ${g.items.length}`}>{g.items.length}</span>}
    >
      {g.about && <p className="gr-fold-about">{g.about}</p>}
      <div className="gr-leafs">
        {g.sections
          ? g.sections.map((s) => [<h3 key={s.title} className="ds-label gr-leaf-head">{s.title}</h3>, ...leafs(s.items)])
          : leafs(g.items)}
      </div>
    </Disclosure>
  );
}
