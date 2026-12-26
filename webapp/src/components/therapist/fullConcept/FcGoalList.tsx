// Обзор целей: названия крупно, под каждым — схемы и режимы тихой строкой.
import { FC_MAX, FC_SHORT } from '../../../../../shared/src/therapy/fullConcept/model';
import { FcSuggestions } from './FcSuggestions';
import type { Doc, FcBlock } from './fcTypes';

type Block = Extract<FcBlock, { kind: 'goals' }>;
interface Props {
  block: Block;
  doc: Doc;
  onChange: (next: Doc) => void;
  onGo: (id: string) => void;
}

export function FcGoalList({ block, doc, onChange, onGo }: Props) {
  const full = block.items.length >= FC_MAX.goals;
  function add(title: string) {
    const next = block.add(title);
    onChange(next.doc(doc));
    // Взятое из подсказки остаётся на обзоре — можно взять следующее.
    if (!title) onGo(next.to);
  }
  return (
    <div className="fc-fields">
      {block.items.map((g) => (
        <button key={g.id} type="button" className="fc-goal" onClick={() => onGo(`goal-${g.id}`)}>
          <span className="fc-goal-title">{g.title?.trim() || 'Без названия'}</span>
          {block.names(g) && <span className="fc-goal-tags">{block.names(g)}</span>}
        </button>
      ))}
      {full
        ? <p className="ds-sub" role="status">{FC_MAX.goals} целей — это предел.</p>
        : <button type="button" className="fc-add" onClick={() => add('')}>+ цель</button>}
      {!full && <FcSuggestions items={block.suggest.filter((s) => s.text.length <= FC_SHORT)} onTake={add} />}
    </div>
  );
}
