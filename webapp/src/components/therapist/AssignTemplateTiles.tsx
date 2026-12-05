import type { CSSProperties } from 'react';
import { SignArt } from '../art/SignArt';
import { PAPER_HUE } from '../../../../shared/src/theme/entityLook';
import { ASSIGN_TEMPLATES, type AssignPreset } from './assignTemplates';

/**
 * «Выдать новое» (вкладка «Задания» карточки клиента): четыре равных плитки на одной бумаге — цвет раздела один;
 * знак тот, что клиент увидит у задания, подпись шаблона — во всплывающей подсказке (therapist-tasks-blank.css).
 */
export function AssignTemplateTiles({ onAssign }: { onAssign: (preset?: AssignPreset) => void }) {
  return (
    <div className="tb-tpls">
      {ASSIGN_TEMPLATES.map(card => (
        <button
          key={card.title} type="button" className="pp-paper tb-tpl" title={card.sub}
          style={{ '--h': PAPER_HUE.straw } as CSSProperties} onClick={() => onAssign(card.preset)}
        >
          <span className="pp-row-art tb-tpl-art" aria-hidden="true"><SignArt sign={card.look.sign} size="row" /></span>
          <span className="tb-tpl-title">{card.title}</span>
        </button>
      ))}
    </div>
  );
}
