import { Fragment } from 'react';
import { hueStyle } from '../../lib/tone';
import { BlankSection } from './blank/BlankSection';
import { GuideTerm } from './guide/GuideTerm';
import type { Recall } from './overviewRecallModel';

/** «Что включается»: режимы с чертой своей группы и словами терапевта, под ними схемы строкой. Пусто — раздела нет. */
export function OverviewRecall({ recall, onAll }: { recall: Recall; onAll: () => void }) {
  const { modes, schemas, more } = recall;
  if (modes.length + schemas.length === 0) return null;
  return (
    <BlankSection sign="layers" title="Что включается">
      <div className="ov-recall">
        {modes.length > 0 && (
          <ul className="tcp-brief-modes" aria-label="Режимы">
            {modes.map((m) => (
              <li key={m.id} className={m.hue === undefined ? 'tcp-brief-mode' : 'tcp-brief-mode tone-border'} style={m.hue === undefined ? undefined : hueStyle(m.hue)}>
                <GuideTerm kind="mode" id={m.id}>{m.name}</GuideTerm>
                {m.text && <span className="ov-mode-text">{m.text}</span>}
              </li>
            ))}
          </ul>
        )}
        {schemas.length > 0 && (
          <p className="ov-schemas"><span>Схемы: </span>
            {schemas.map((s, i) => <Fragment key={s.id}>{i > 0 && ' · '}<GuideTerm kind="schema" id={s.id}>{s.name}</GuideTerm></Fragment>)}
          </p>
        )}
        {more && <button type="button" className="ds-link tcp-more" onClick={onAll}>{more}</button>}
      </div>
    </BlankSection>
  );
}
