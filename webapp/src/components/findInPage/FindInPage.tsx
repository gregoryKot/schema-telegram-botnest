import { useEffect, useState } from 'react';
import { useFindRequest, type FoundOnPage } from './useFindRequest';
import { revealRange, scrollToRange } from './pageRanges';
import { paintFound } from './findHighlight';
import '../../styles/find-in-page.css';

/**
 * Найденное на открытом листе или статье (запрос — findRequest.ts): все совпадения подсвечены. Лист остаётся
 * сверху, с названием, — к совпадению ведёт кнопка; статья прокручивается сразу. Полоса снизу — «2 из 5»,
 * к предыдущему и следующему, убрать. Лист закрылся — полоса уходит сама.
 */
export function FindInPage() {
  const [found, close] = useFindRequest();
  // Новое найденное — новая полоса: счёт с первого совпадения.
  return found && <FindBar key={found.id} found={found} close={close} />;
}

function FindBar({ found, close }: { found: FoundOnPage; close: () => void }) {
  const [at, setAt] = useState(() => (found.root.matches('.art-page--read') ? 0 : -1)); // -1 — ещё не переходили

  useEffect(() => {
    const current: Range | undefined = found.ranges[at];
    const clear = paintFound(found.ranges, current);
    if (current) revealRange(current);
    // Вкладка открывается рендером React — прокрутка после него.
    const t = setTimeout(() => current && scrollToRange(current), 60);
    return () => { clearTimeout(t); clear(); };
  }, [found, at]);

  useEffect(() => {
    const watch = new MutationObserver(() => { if (!found.root.isConnected) close(); });
    watch.observe(document.body, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, [found, close]);

  const n = found.ranges.length;
  // Заголовок и так перед глазами — первый переход ведёт к совпадению в тексте, если такое есть.
  const jump = () => setAt(Math.max(0, found.ranges.findIndex((r) => !r.startContainer.parentElement?.closest('h1, h2'))));
  const go = (step: number) => setAt((i) => (i + step + n) % n);
  return (
    <div className="find-bar" role="status">
      <span className="find-bar-text"><span className="find-bar-query">«{found.query}»</span><span>· {at < 0 ? `найдено: ${n}` : `${at + 1} из ${n}`}</span></span>
      {at < 0 && <button type="button" className="ds-btn ds-btn--secondary find-bar-jump" onClick={jump}>К совпадению</button>}
      {at >= 0 && n > 1 && (
        <>
          <button type="button" className="ds-btn ds-btn--icon find-bar-btn" aria-label="Предыдущее совпадение" onClick={() => go(-1)}>↑</button>
          <button type="button" className="ds-btn ds-btn--icon find-bar-btn" aria-label="Следующее совпадение" onClick={() => go(1)}>↓</button>
        </>
      )}
      <button type="button" className="ds-btn ds-btn--icon find-bar-btn" aria-label="Убрать подсветку" onClick={close}>×</button>
    </div>
  );
}
