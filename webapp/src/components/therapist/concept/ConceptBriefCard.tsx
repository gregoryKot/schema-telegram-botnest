import { DigestChips } from '../../../../../shared/src/therapy/conceptGraph/DigestChips';
import type { BriefSection } from '../../../../../shared/src/therapy/conceptBrief/conceptBrief';
import { hueStyle } from '../../../lib/tone';
import { GuideTerm } from '../guide/GuideTerm';
import { useGuideTermOpen } from '../guide/guideTermContext';
import { SelectedSchemas } from './ConceptSelected';

// Блок экрана «Главное»: подпись над линией и содержимое, без подложки и знака раздела (цветные листы и картинки спорили
// с текстом). Цвет — только черта группы: схемы — тем же SelectedSchemas, что «Обзор», режим — чертой своей группы.
export function ConceptBriefCard({ section: s }: { section: BriefSection }) {
  const open = useGuideTermOpen();
  return (
    <section className="tcp-brief-card" aria-label={s.label}>
      <h3 className="ds-label tcp-brief-label">{s.label}</h3>
      {s.id === 'schemas' ? (
        <SelectedSchemas ids={s.items.flatMap((it) => (it.ref ? [it.ref.id] : []))} />
      ) : s.kind === 'chips' ? (
        <DigestChips items={s.items.map((it) => ({ ...it, sign: undefined }))} onOpen={open ?? undefined} />
      ) : s.kind === 'modes' ? (
        <ul className="tcp-brief-modes">
          {s.modes.map((m) => (
            <li key={m.modeId} className={m.hue === undefined ? 'tcp-brief-mode' : 'tcp-brief-mode tone-border'} style={m.hue === undefined ? undefined : hueStyle(m.hue)}>
              <span className="tcp-brief-mode-head">
                <b><GuideTerm kind="mode" id={m.modeId}>{m.name}</GuideTerm></b>
                <span className="ds-sub">{m.lane}</span>
              </span>
              {m.manifest && <div className="tcp-brief-mode-text">{m.manifest}</div>}
              {m.schemas.length > 0 && <div className="ds-sub">Схемы: {m.schemas.join(' · ')}</div>}
            </li>
          ))}
        </ul>
      ) : (
        <div className="tcp-brief-text">{s.text}</div>
      )}
    </section>
  );
}
