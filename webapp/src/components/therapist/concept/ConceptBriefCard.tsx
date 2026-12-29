import { DigestChips } from '../../../../../shared/src/therapy/conceptGraph/DigestChips';
import type { BriefSection } from '../../../../../shared/src/therapy/conceptBrief/conceptBrief';
import { FoldText } from '../FoldText';
import { GuideTerm } from '../guide/GuideTerm';
import { useGuideTermOpen } from '../guide/guideTermContext';
import { SelectedSchemas } from './ConceptSelected';

// Блок экрана «Главное»: тихая плитка с подписью. Группу называет слово, имена — нажимаемые строки.
export function ConceptBriefCard({ section: s }: { section: BriefSection }) {
  const open = useGuideTermOpen();
  return (
    <section className="ds-card ds-card--tile tcp-brief-card" aria-label={s.label}>
      <h3 className="ds-label tcp-brief-label">{s.label}</h3>
      {s.id === 'schemas' ? (
        <SelectedSchemas ids={s.items.flatMap((it) => (it.ref ? [it.ref.id] : []))} />
      ) : s.kind === 'chips' ? (
        <DigestChips items={s.items.map((it) => ({ ...it, sign: undefined }))} onOpen={open ?? undefined} />
      ) : s.kind === 'modes' ? (
        <ul className="tcp-brief-modes">
          {s.modes.map((m) => (
            <li key={m.modeId} className="tcp-brief-mode">
              <span className="tcp-brief-mode-head">
                <span className="tcp-brief-mode-name"><GuideTerm kind="mode" id={m.modeId}>{m.name}</GuideTerm></span>
                <span className="ds-sub">{m.lane}</span>
              </span>
              {m.manifest && <div className="tcp-brief-mode-text"><FoldText length={m.manifest.length} what={m.name}>{m.manifest}</FoldText></div>}
              {m.schemas.length > 0 && <div className="ds-sub">Схемы: {m.schemas.join(' · ')}</div>}
            </li>
          ))}
        </ul>
      ) : (
        <div className="tcp-brief-text"><FoldText length={s.text?.length ?? 0} what={s.label}>{s.text}</FoldText></div>
      )}
    </section>
  );
}
