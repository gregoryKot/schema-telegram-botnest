import { useMemo, useRef } from 'react';
import { useTr } from '../../../utils/addressForm';
import type { ClientDetail } from '../clientSheetTypes';
import { ConceptFullscreenSheet, type SheetBack } from '../ConceptFullscreenSheet';
import { ConceptBriefCard } from './ConceptBriefCard';
import { BRIEF_BLOCKS, buildConceptBrief } from '../../../../../shared/src/therapy/conceptBrief/conceptBrief';
import { useBriefBlocks } from './useBriefBlocks';
import { briefColumnCount, briefWeight, packBrief } from './briefColumns';
import { useContainerWidth } from '../../../../../shared/src/therapy/conceptGraph/diagram/useContainerWidth';
import { PaperEmpty } from '../../art/PaperEmpty';
import { Cluster } from '../../art/PaperArtSigns';

export const BRIEF_TITLE = 'Главное';
const COLUMN = 1320; // ширина листа: шапка, выбор блоков и колонки стоят по одной оси, по центру широкого экрана

// Экран «Главное»: самое важное из концептуализации на одном экране — выбранные блоки колонками (раскладка — briefColumns.ts).
// Какие блоки показывать, терапевт отмечает словами под шапкой (выбор ходит между устройствами — useBriefBlocks). Пустые блоки
// колонку не занимают: они названы одной строкой внизу; все пусты — «зачем» и одно действие (закрыть лист к полям). Только чтение; данные те же, что в видах «Схема» и «Поля», с черновиком поверх.
export function ConceptBriefSheet({ detail, onClose }: { detail: ClientDetail; onClose: () => void }) {
  const tr = useTr();
  const [ids, toggle] = useBriefBlocks();
  const { concept, localConcept, selectedClient } = detail;
  const sections = useMemo(() => buildConceptBrief(concept, localConcept, ids), [concept, localConcept, ids]);
  const who = selectedClient?.clientAlias ?? selectedClient?.name;
  const [pageRef, width] = useContainerWidth(0);
  const backRef = useRef<SheetBack | null>(null);
  const filled = sections.filter((s) => !s.empty);
  const empty = sections.filter((s) => s.empty);
  const columns = packBrief(filled, briefColumnCount(width), briefWeight);
  const picker = (
    <div className="tcp-brief-pick">
      <div className="ds-sub">
        {tr('Что показывать — выбери, выбор запомнится.', 'Что показывать — выберите, выбор запомнится.')}
      </div>
      <div className="tcp-brief-opts" role="group" aria-label="Что показывать">
        {BRIEF_BLOCKS.map((b) => {
          const on = ids.includes(b.id);
          return (
            <button key={b.id} type="button" className={on ? 'tcp-brief-opt is-on' : 'tcp-brief-opt'} aria-pressed={on} onClick={() => toggle(b.id)}>
              <span>{b.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
  return (
    <ConceptFullscreenSheet title={who ? `${BRIEF_TITLE} · ${who}` : BRIEF_TITLE} closeLabel="Закрыть" onClose={onClose} backRef={backRef} column={COLUMN}>
      <div ref={pageRef} className="tcp-brief-page" style={{ maxWidth: COLUMN }}>
        {picker}
        {sections.length === 0 && (
          <p className="ds-sub tcp-brief-none">{tr('Ни один блок не выбран — отметь выше, что показывать.', 'Ни один блок не выбран — отметьте выше, что показывать.')}</p>
        )}
        {filled.length > 0 && (
          <div className="tcp-brief-grid">
            {columns.map((col) => (
              <div key={col[0]?.id} className="tcp-brief-col">{col.map((s) => <ConceptBriefCard key={s.id} section={s} />)}</div>
            ))}
          </div>
        )}
        {sections.length > 0 && filled.length === 0 && (
          <div className="tcp-brief-blank">
            <PaperEmpty art={Cluster} title="Концептуализация пока пустая">
              {tr(
                'Здесь соберётся главное о клиенте на одном экране — к сессии или супервизии. Заполни схемы, режимы и цели во вкладке, и блоки появятся сами.',
                'Здесь соберётся главное о клиенте на одном экране — к сессии или супервизии. Заполните схемы, режимы и цели во вкладке, и блоки появятся сами.',
              )}
            </PaperEmpty>
            <button type="button" className="ds-btn ds-btn--primary" onClick={() => backRef.current?.()}>Заполнить концептуализацию</button>
          </div>
        )}
        {filled.length > 0 && empty.length > 0 && <p className="ds-sub tcp-brief-quiet">Пока пусто: {empty.map((s) => s.label).join(' · ')}</p>}
      </div>
    </ConceptFullscreenSheet>
  );
}
