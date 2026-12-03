import { useEffect, useState } from 'react';
import { useFindRequest, type FoundOnPage } from './useFindRequest';
import { revealRange, scrollToRange } from './pageRanges';
import '../../styles/find-in-page.css';

type Highlights = { set(name: string, h: unknown): void; delete(name: string): void };
type HighlightCtor = new (...ranges: Range[]) => unknown;
/** CSS Custom Highlight API: подсветка без правки DOM; нет его (старый iOS) — только прокрутка. */
const highlightApi = () => {
  const registry = (globalThis.CSS as unknown as { highlights?: Highlights } | undefined)?.highlights;
  const Ctor = (globalThis as unknown as { Highlight?: HighlightCtor }).Highlight;
  return registry && Ctor ? { registry, Ctor } : null;
};

/**
 * Найденное на открытом листе или статье (запрос — findRequest.ts): все совпадения подсвечены, текущее ярче
 * и прокручено к середине экрана; полоса снизу — «2 из 5», к предыдущему и следующему, убрать.
 * Лист закрылся — полоса уходит сама.
 */
export function FindInPage() {
  const [found, close] = useFindRequest();
  // Новое найденное — новая полоса: счёт с первого совпадения.
  return found && <FindBar key={found.id} found={found} close={close} />;
}

function FindBar({ found, close }: { found: FoundOnPage; close: () => void }) {
  const [at, setAt] = useState(0);

  useEffect(() => {
    const api = highlightApi();
    const current = found.ranges[at];
    revealRange(current);
    // Вкладка открывается рендером React — прокрутка после него.
    const t = setTimeout(() => scrollToRange(current), 60);
    api?.registry.set('find-hit', new api.Ctor(...found.ranges));
    api?.registry.set('find-current', new api.Ctor(current));
    return () => { clearTimeout(t); api?.registry.delete('find-hit'); api?.registry.delete('find-current'); };
  }, [found, at]);

  useEffect(() => {
    const watch = new MutationObserver(() => { if (!found.root.isConnected) close(); });
    watch.observe(document.body, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, [found, close]);

  const n = found.ranges.length;
  const go = (step: number) => setAt((i) => (i + step + n) % n);
  return (
    <div className="find-bar" role="status">
      <span className="find-bar-text">«{found.query}» · {at + 1} из {n}</span>
      {n > 1 && (
        <>
          <button type="button" className="ds-btn ds-btn--icon find-bar-btn" aria-label="Предыдущее совпадение" onClick={() => go(-1)}>↑</button>
          <button type="button" className="ds-btn ds-btn--icon find-bar-btn" aria-label="Следующее совпадение" onClick={() => go(1)}>↓</button>
        </>
      )}
      <button type="button" className="ds-btn ds-btn--icon find-bar-btn" aria-label="Убрать подсветку" onClick={close}>×</button>
    </div>
  );
}
