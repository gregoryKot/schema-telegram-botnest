import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import '../../../../styles/path-print.css';
import { api } from '../../../../api';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import type { PlanWorkSummary } from '../../../../../../shared/src/therapy/plan/planWork';
import type { TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import { buildPathTemplates } from '../../../../../../shared/src/therapy/path/templates';
import type { ClientNameSource } from '../../../../../../shared/src/therapy/clientInitials';
import { trackPathPrinted } from '../../../../../../shared/src/share/pathAnalytics';
import { useTr } from '../../../../utils/addressForm';
import { buildPathPrintSheet } from './pathPrintModel';
import { PrintItems } from './PrintItems';

interface Props {
  client: ClientNameSource;
  path: TherapyPath | null | undefined;
  items: readonly PlanItem[];
  work: ReadonlyMap<number, PlanWorkSummary>;
}

/** «Печать» пути (#1522): лист A4 рисуется в body только на время печати и виден лишь в `@media print`.
 *  `node` держат на вкладке, `print` зовёт пункт меню. */
export function usePathPrint({ client, path, items, work }: Props) {
  const tr = useTr();
  const templates = useMemo(() => buildPathTemplates(tr), [tr]);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done);
    window.print();
    return () => window.removeEventListener('afterprint', done);
  }, [printing]);

  // Без `afterprint` (часть мобильных веб-вью) лист остаётся в body — повторное нажатие печатает его снова.
  const start = () => {
    trackPathPrinted(api, path?.phases.length ?? 0);
    if (printing) window.print(); else setPrinting(true);
  };
  const sheet = printing && path ? buildPathPrintSheet(client, path, items, work, templates) : null;

  const node = sheet && createPortal(
    <article className="prt-sheet">
      <header className="prt-head">
        <h1>Путь терапии · {sheet.client}</h1>
        <p>Старт {sheet.start} · напечатано {sheet.printedOn}</p>
      </header>
      {sheet.phases.map((p) => (
        <section key={p.title} className="prt-phase">
          <h2>{p.title} <span className="prt-state">{p.state}</span></h2>
          {p.term && <p className="prt-term">{p.term}</p>}
          {p.goal && <p className="prt-goal">Цель: {p.goal}</p>}
          <PrintItems items={p.items} />
        </section>
      ))}
      {sheet.unphased.length > 0 && (
        <section className="prt-phase">
          <h2>Без фазы</h2>
          <PrintItems items={sheet.unphased} />
        </section>
      )}
    </article>,
    document.body,
  );
  return { print: start, node };
}
