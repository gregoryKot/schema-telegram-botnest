// Главы «Всего случая»: на экране раскрываются по тапу, на печати (без go) — все целиком.
import { Disclosure, DS_FOLD } from '../../../../../shared/src/components/Disclosure';
import { Entry } from './FcCaseParts';
import type { FcCaseModel } from './fcCaseBase';

interface Props {
  model: FcCaseModel;
  go?: (to: string) => void;
  /** null — раскрыта первая глава. */
  open?: string[] | null;
  onOpen?: (next: string[]) => void;
}

export function FcCaseParts({ model, go, open, onOpen }: Props) {
  const opened = open ?? model.parts.slice(0, 1).map((p) => p.id);
  const toggle = (id: string) => onOpen?.(opened.includes(id) ? opened.filter((x) => x !== id) : [...opened, id]);
  return (
    <>
      {model.parts.map((p) => {
        const items = p.items.map((item, i) => <Entry key={`${item.to}-${i}`} item={item} go={go} />);
        return go ? (
          <Disclosure key={p.id} classes={DS_FOLD} className="fc-case-part" title={p.title} open={opened.includes(p.id)} onToggle={() => toggle(p.id)}>
            {items}
          </Disclosure>
        ) : (
          <section key={p.id} className="fc-case-part">
            <h3 className="fc-case-title">{p.title}</h3>
            {items}
          </section>
        );
      })}
    </>
  );
}
