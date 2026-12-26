import { useMemo, useState } from 'react';
import { ConceptToggleChip } from '../../../../../shared/src/therapy/conceptGraph/ConceptToggleChip';
import { DigestChips } from '../../../../../shared/src/therapy/conceptGraph/DigestChips';
import { useGuide } from '../../../../../shared/src/therapy/conceptGraph/guideLoader';
import { concernGuideLook } from '../../../sections/guide/guideReferenceConcerns';
import { useTr } from '../../../utils/addressForm';
import { SkeletonLines } from '../../Skeleton';
import type { ClientDetail } from '../clientSheetTypes';
import { ConceptPickCard } from './ConceptPickCard';
import { useGuideTermOpen } from '../guide/guideTermContext';
import { PAPER_HUE } from '../../../../../shared/src/theme/entityLook';

export const CONCERN_CARD_TITLE = 'Запрос из справочника';
export const CONCERN_CARD_HINT =
  'Из вкладки справочника «С чем приходят клиенты». Клиент эти отметки не видит.';

// Запросы и расстройства клиента — отметки терапевта по статьям справочника (свободный текст
// остаётся в разделе «Текущие проблемы»). Названия — из ленивого чанка справочника (guideLoader).
export function ConceptConcernCard({ detail, onEditing }: { detail: Pick<ClientDetail, 'activeConcernIds' | 'toggleConcernId'>; onEditing?: (open: boolean) => void }) {
  const { activeConcernIds, toggleConcernId } = detail;
  const tr = useTr();
  const guide = useGuide();
  const open = useGuideTermOpen();
  const concerns = useMemo(
    () => (guide ? guide.buildConcernGuides(tr).map((c) => ({ id: c.id, name: c.name, ...concernGuideLook(c.id) })) : []),
    [guide, tr],
  );
  const chosen = concerns.filter((c) => activeConcernIds.includes(c.id));
  const [editing, setEditingState] = useState(false);
  const setEditing = (v: boolean) => { setEditingState(v); onEditing?.(v); };
  if (activeConcernIds.length === 0 && !editing) return <button type="button" className="ds-link tcp-add" onClick={() => setEditing(true)}>+ запрос из справочника</button>;
  const pending = guide === undefined ? <SkeletonLines widths={['60%', '40%']} /> : null;
  const failed = guide === null ? <p className="ds-sub">{tr('Список запросов не загрузился — обнови страницу.', 'Список запросов не загрузился — обновите страницу.')}</p> : null;
  return (
    <ConceptPickCard
      title={CONCERN_CARD_TITLE}
      hue={PAPER_HUE.straw}
      sign="path_assessment"
      empty={activeConcernIds.length === 0}
      startOpen={editing}
      onEditing={setEditing}
      selected={pending ?? failed ?? (chosen.length > 0 ? <DigestChips items={chosen.map((c) => ({ text: c.name, sign: c.sign, ref: { kind: 'concern', id: c.id } }))} onOpen={open ?? undefined} /> : null)}
      editor={pending ?? failed ?? (
        <div className="cg-pick-rows cg-pick-rows--bare">
          {concerns.map((c) => (
            <ConceptToggleChip
              key={c.id}
              label={c.name}
              color="var(--accent)"
              hue={c.hue}
              sign={c.sign}
              active={activeConcernIds.includes(c.id)}
              onClick={() => toggleConcernId(c.id)}
            />
          ))}
        </div>
      )}
    >
      {editing && <p className="tcp-tile-empty">{CONCERN_CARD_HINT}</p>}
    </ConceptPickCard>
  );
}
