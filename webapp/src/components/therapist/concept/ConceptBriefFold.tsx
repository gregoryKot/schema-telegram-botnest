import { useState } from 'react';
import { Disclosure } from '../../../../../shared/src/components/Disclosure';
import { domainLook, modeGroupLook } from '../../../../../shared/src/theme/entityLook';
import { pluralRu } from '../../../../../shared/src/utils/pluralRu';
import { SignArt } from '../../art/SignArt';
import { modeGuideLook, schemaGuideLook } from '../guide/guideLook';
import type { RecordGroup, RecordKind, RecordRef } from './conceptTabModel';
import { recordWords } from './conceptCycleModel';

const CLASSES = { root: 'tcp-fold', btn: 'ds-list-row ds-list-row--hover tcp-fold-head', label: 'tcp-fold-label', chev: 'ds-fold-chev tcp-fold-chev', body: 'tcp-fold-body' };

// Схемы или режимы в «Коротко» — свёрнутой строкой, как карточка группы справочника: название, число, знаки групп
// (без цвета: цвет на вкладке — только у цикла), число групп и шеврон. Раскрытая — записи в две колонки, тап — лист записи.
export function ConceptBriefFold({ kind, groups, onOpen }: { kind: RecordKind; groups: RecordGroup[]; onOpen: (ref: RecordRef) => void }) {
  const [open, setOpen] = useState(false);
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  if (count === 0) return null;
  const schema = kind === 'schema';
  const groupSign = (id: string) => (schema ? domainLook(id) : modeGroupLook(id))?.sign;
  const itemSign = (id: string) => (schema ? schemaGuideLook(id) : modeGuideLook(id))?.sign;
  const n = groups.length;
  const groupsText = `${n} ${schema ? pluralRu(n, 'домен', 'домена', 'доменов') : pluralRu(n, 'группа', 'группы', 'групп')}`;
  return (
    <Disclosure
      open={open} onToggle={() => setOpen(!open)} classes={CLASSES} className={open ? 'is-open' : undefined}
      title={<><span className="tcp-fold-title">{schema ? 'Схемы' : 'Режимы'}</span><span className="tcp-fold-count">{count}</span></>}
      sub={(
        <>
          <span className="tcp-fold-signs" aria-hidden="true">
            {groups.map((g) => { const s = groupSign(g.id); return s ? <SignArt key={g.id} sign={s} size="row" /> : null; })}
          </span>
          <span className="tcp-fold-sub">{groupsText}</span>
        </>
      )}
    >
      <div className="tcp-fold-list">
        {groups.flatMap((g) => g.items.map((r) => {
          const sign = itemSign(r.id);
          const words = recordWords(r);
          return (
            <button key={r.id} type="button" className="tcp-fold-row" onClick={() => onOpen({ kind, id: r.id })}>
              <span className="tcp-fold-row-sign" aria-hidden="true">{sign && <SignArt sign={sign} size="row" />}</span>
              <span className="tcp-fold-row-body">
                <span className="tcp-fold-row-title">{r.term}</span>
                {words && <span className="tcp-fold-row-sub">{words}</span>}
                <span className="tcp-fold-row-group">{g.title}</span>
              </span>
            </button>
          );
        }))}
      </div>
    </Disclosure>
  );
}
