import { useState, type ReactNode } from 'react';
import { ConceptGroup } from '../../../../shared/src/therapy/conceptGraph/ConceptGroup';
import { ConceptToggleChip } from '../../../../shared/src/therapy/conceptGraph/ConceptToggleChip';
import type { NamedMode } from './useCustomModeNames';

export type WithKind = 'modes' | 'schemas' | 'needs';

/** Кнопка выбора в ряду «С чем работали»: пусто — «+ Режимы», выбранное — тут же именами. */
export function WithChip({ title, names, open, onToggle }: { title: string; names: string[]; open: boolean; onToggle: () => void }) {
  return (
    <button type="button" className={`ds-chip ds-chip--toggle tsd-chip${names.length > 0 ? ' is-on' : ''}`} aria-expanded={open} onClick={onToggle}>
      {names.length > 0 ? `${title}: ${names.join(', ')}` : `+ ${title}`}
    </button>
  );
}

/** Раскрытый выбор: сначала свои у клиента, «Все» открывает полный список. */
export function PickPanel({ own, children }: { own: boolean; children: (all: boolean) => ReactNode }) {
  const [all, setAll] = useState(!own);
  return (
    <div className="sw-pick">
      {children(all)}
      {own && <button type="button" className="sw-pick-all" onClick={() => setAll(!all)}>{all ? 'Только у клиента' : 'Все'}</button>}
    </div>
  );
}

/** Свои режимы терапевта — отдельной группой после справочника; выбранный виден и в коротком списке. */
export function CustomModeChips({ modes, picked, onToggle }: { modes: NamedMode[]; picked: string[]; onToggle: (id: string) => void }) {
  if (modes.length === 0) return null;
  return (
    <ConceptGroup look={null} title="Свои режимы">
      {modes.map(m => <ConceptToggleChip key={m.id} label={m.name} color="var(--text-sub)" active={picked.includes(m.id)} onClick={() => onToggle(m.id)} />)}
    </ConceptGroup>
  );
}
