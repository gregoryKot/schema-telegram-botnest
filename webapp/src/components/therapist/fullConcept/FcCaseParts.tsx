// Тело «Всего случая»: на экране запись — кнопка к своему вопросу, на печати — просто блок.
import type { FcCaseModel, FcItem, FcName } from './fcCaseBase';

type Go = ((to: string) => void) | undefined;

function Tap({ to, go, className, children }: { to: string; go: Go; className: string; children: React.ReactNode }) {
  return go
    ? <button type="button" className={className} data-to={to} onClick={() => go(to)}>{children}</button>
    : <div className={className}>{children}</div>;
}

function Entry({ item, go }: { item: FcItem; go: Go }) {
  return (
    <Tap to={item.to} go={go} className="fc-case-item">
      {item.head && <span className="fc-case-head">{item.head}</span>}
      {!!item.tags?.length && <span className="fc-case-tags">{item.tags.map((t) => <span key={t} className="fc-case-tag">{t}</span>)}</span>}
      {item.lines?.map((l, i) => (
        <span key={i} className={`fc-case-line${l.label ? '' : ' is-bare'}`}>
          {l.label && <span className="fc-case-label">{l.label}</span>}
          <span className="fc-case-text">{l.text}</span>
        </span>
      ))}
    </Tap>
  );
}

const names = (list: FcName[], go: Go, className: string) =>
  list.map((x) => <Tap key={x.to} to={x.to} go={go} className={className}>{x.name}</Tap>);

/** Главное крупно: схемы и чем от них защищаются. */
export function FcCaseBrief({ model, go }: { model: FcCaseModel; go?: (to: string) => void }) {
  if (!model.schemas.length && !model.copings.length) return null;
  return (
    <section className="fc-case-brief" aria-label="Коротко">
      {model.schemas.length > 0 && (
        <>
          <h3 className="ds-label">Главные схемы</h3>
          <div className="fc-case-schemas">{names(model.schemas, go, 'fc-case-schema')}</div>
        </>
      )}
      {model.copings.length > 0 && (
        <>
          <h3 className="ds-label">Копинги</h3>
          <div className="fc-case-tags">{names(model.copings, go, 'fc-case-coping')}</div>
        </>
      )}
    </section>
  );
}

export function FcCaseParts({ model, go }: { model: FcCaseModel; go?: (to: string) => void }) {
  return (
    <>
      {model.parts.map((p) => (
        <section key={p.id} className="fc-case-part fc-tone" style={{ '--h': p.hue } as React.CSSProperties}>
          <h3 className="fc-case-title"><span className="fc-dot" aria-hidden="true" />{p.title}</h3>
          {p.items.map((item, i) => <Entry key={`${item.to}-${i}`} item={item} go={go} />)}
        </section>
      ))}
    </>
  );
}
